import { randomUUID } from "node:crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { auth as clerkAuth } from "@clerk/nextjs/server";
import { tasks } from "@trigger.dev/sdk";
import type { generateVideoTask } from "@/trigger/generate-video";
import type { generateImageTask } from "@/trigger/generate-image";
import type { generateSpeechTask } from "@/trigger/generate-speech";
import { videoDb } from "@/lib/video-db";
import { videoStorage } from "@/lib/video-storage";
import { refundCredits, reserveCredits } from "@/lib/credits";
import { syncOrgCredits } from "@/lib/credits-server";
import { IMAGE_MODELS, MOTION_MODEL, SPEECH_MODEL, VIDEO_MODELS, type ImageModelId, type VideoModelId } from "@/lib/catalog";
import { liveQuote } from "@/lib/provider-pricing";

export async function GET() {
  const { userId, orgId } = await clerkAuth();
  if (!userId) return Response.json({ error: "Sign in to view creations." }, { status: 401 });
  if (!orgId) return Response.json({ creations: [], balance: 0, teamActive: false });
  try {
    const teamActive = await syncOrgCredits(orgId);
    const [items, account] = await Promise.all([
      videoDb().query("SELECT id, kind, model, prompt, duration, status, error, credits_charged, created_at FROM creations WHERE org_id = $1 ORDER BY created_at DESC LIMIT 50", [orgId]),
      videoDb().query("SELECT balance FROM org_credit_accounts WHERE org_id = $1", [orgId]),
    ]);
    return Response.json({ creations: items.rows, balance: account.rows[0]?.balance ?? 0, teamActive });
  } catch (error) {
    console.error("Could not load creations", error);
    return Response.json({ error: "Could not load your workspace." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const { userId, orgId } = await clerkAuth();
  if (!userId) return Response.json({ error: "Sign in to create." }, { status: 401 });
  if (!orgId) return Response.json({ error: "Choose or create a team first." }, { status: 403 });
  if (!process.env.TRIGGER_SECRET_KEY) return Response.json({ error: "Background tasks are unavailable." }, { status: 503 });
  if (Number(request.headers.get("content-length") ?? 0) > 55_000_000) return Response.json({ error: "Upload is too large." }, { status: 413 });

  let raw: Record<string, unknown>;
  let source: File | null = null;
  try {
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await request.formData();
      source = form.get("source") instanceof File ? form.get("source") as File : null;
      raw = Object.fromEntries(form.entries());
    } else {
      raw = await request.json();
    }
  } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }

  const kind = raw.kind;
  const prompt = typeof raw.prompt === "string" ? raw.prompt.trim() : "";
  const duration = Number(raw.duration ?? 4);
  const aspectRatio = String(raw.aspectRatio ?? "16:9");
  const model = String(raw.model ?? "");
  if (!prompt || prompt.length > 2000) return Response.json({ error: "Enter up to 2000 characters." }, { status: 400 });
  let credits: number;
  if (kind === "video" || kind === "image-video") {
    if (!(model in VIDEO_MODELS) || !VIDEO_MODELS[model as VideoModelId].seconds.includes(duration as never) || !["16:9", "9:16", "1:1"].includes(aspectRatio)) return Response.json({ error: "Unsupported video settings." }, { status: 400 });
    if (kind === "image-video" && (!source || source.type !== "image/png" || source.size < 1000 || source.size > 20_000_000)) return Response.json({ error: "Upload a PNG under 20 MB." }, { status: 400 });
    credits = 0;
  } else if (kind === "motion") {
    if (!source || source.type !== "video/mp4" || source.size < 1000 || source.size > 50_000_000 || ![4, 6, 8, 10, 12].includes(duration)) return Response.json({ error: "Upload an MP4 under 50 MB and choose a supported output length." }, { status: 400 });
    credits = 0;
  } else if (kind === "image") {
    if (!(model in IMAGE_MODELS)) return Response.json({ error: "Unsupported image model." }, { status: 400 });
    credits = 0;
  } else if (kind === "speech") {
    if (prompt.length > 3000) return Response.json({ error: "Speech is limited to 3000 characters." }, { status: 400 });
    credits = 0;
  } else return Response.json({ error: "Unsupported creation type." }, { status: 400 });

  try {
    credits = await liveQuote(kind, kind === "motion" ? MOTION_MODEL : kind === "speech" ? SPEECH_MODEL : model, kind === "speech" ? prompt.length : kind === "image" ? 1 : duration);
  } catch (error) {
    console.error("Could not price creation", error);
    return Response.json({ error: "Current model pricing is unavailable. Please try again." }, { status: 503 });
  }

  const teamActive = await syncOrgCredits(orgId);
  if (!teamActive) return Response.json({ error: "The Team plan is required to generate. Open Billing to subscribe." }, { status: 402 });
  const creationId = randomUUID();
  if (!await reserveCredits(orgId, credits, creationId)) return Response.json({ error: "Your team is out of credits." }, { status: 402 });
  try {
    const sourceKey = kind === "motion" ? `uploads/${orgId}/${creationId}.mp4` : kind === "image-video" ? `uploads/${orgId}/${creationId}.png` : null;
    await videoDb().query("INSERT INTO creations (id, org_id, user_id, kind, model, prompt, duration, aspect_ratio, source_key, status, credits_charged) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'queued',$10)", [creationId, orgId, userId, kind, kind === "motion" ? MOTION_MODEL : kind === "speech" ? SPEECH_MODEL : model, prompt, kind === "image" || kind === "speech" ? null : duration, kind === "image" || kind === "speech" ? null : aspectRatio, sourceKey, credits]);
    if (source && sourceKey) {
      const { client, bucket } = videoStorage();
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: sourceKey, Body: new Uint8Array(await source.arrayBuffer()), ContentType: source.type }));
    }
    let runId: string;
    if (kind === "video" || kind === "image-video" || kind === "motion") {
      const run = await tasks.trigger<typeof generateVideoTask>("generate-video", { creationId, orgId, credits, kind, model: kind === "motion" ? MOTION_MODEL : model as VideoModelId, prompt, duration, aspectRatio: aspectRatio as "16:9" | "9:16" | "1:1", sourceKey: sourceKey ?? undefined });
      runId = run.id;
    } else if (kind === "image") {
      const run = await tasks.trigger<typeof generateImageTask>("generate-image", { creationId, orgId, credits, model: model as ImageModelId, prompt });
      runId = run.id;
    } else {
      const run = await tasks.trigger<typeof generateSpeechTask>("generate-speech", { creationId, orgId, credits, text: prompt });
      runId = run.id;
    }
    await videoDb().query("UPDATE creations SET run_id = $2, updated_at = now() WHERE id = $1", [creationId, runId]);
    return Response.json({ creationId, credits });
  } catch (error) {
    console.error("Could not start creation", error);
    await videoDb().query("UPDATE creations SET status = 'failed', error = 'Could not start generation.', updated_at = now() WHERE id = $1", [creationId]);
    await refundCredits(orgId, credits, creationId);
    return Response.json({ error: "Could not start generation. Credits were refunded." }, { status: 502 });
  }
}
