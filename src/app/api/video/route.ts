import { auth, tasks } from "@trigger.dev/sdk";
import type { generateVideoTask } from "@/trigger/generate-video";

export async function POST(request: Request) {
  if (!process.env.TRIGGER_SECRET_KEY) {
    return Response.json({ error: "TRIGGER_SECRET_KEY is not configured." }, { status: 503 });
  }
  let body: unknown;
  try { body = await request.json(); } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return Response.json({ error: "A prompt is required." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";
  const duration = input.duration === undefined ? 4 : Number(input.duration);
  const aspectRatio = input.aspectRatio === undefined ? "16:9" : input.aspectRatio;
  if (!prompt || prompt.length > 2000 || !Number.isInteger(duration) || duration < 2 || duration > 12 || !["16:9", "9:16", "1:1"].includes(String(aspectRatio))) {
    return Response.json({ error: "Enter a prompt (up to 2000 characters), duration 2–12 seconds, and a supported aspect ratio." }, { status: 400 });
  }

  try {
    const handle = await tasks.trigger<typeof generateVideoTask>("generate-video", {
      prompt, duration, aspectRatio: aspectRatio as "16:9" | "9:16" | "1:1",
    });
    const accessToken = await auth.createPublicToken({
      scopes: { read: { runs: [handle.id] } },
      expirationTime: "1hr",
    });
    return Response.json({ runId: handle.id, accessToken });
  } catch (error) {
    console.error("Could not start video generation", error);
    return Response.json({ error: "Could not start the video task. Check the Trigger.dev worker and API key." }, { status: 502 });
  }
}
