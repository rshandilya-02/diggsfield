import { experimental_generateVideo as generateVideo } from "ai";
import { AbortTaskRunError, logger, task } from "@trigger.dev/sdk";
import { HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { videoDb } from "@/lib/video-db";
import { videoPlaybackUrl, videoStorage } from "@/lib/video-storage";
import { refundCredits } from "@/lib/credits";
import { MOTION_MODEL, VIDEO_MODELS, type VideoModelId } from "@/lib/catalog";

type VideoRequest = {
  creationId: string;
  orgId: string;
  credits: number;
  kind: "video" | "image-video" | "motion";
  model: VideoModelId;
  prompt: string;
  duration: number;
  aspectRatio: "16:9" | "9:16" | "1:1";
  sourceKey?: string;
};

export const generateVideoTask = task({
  id: "generate-video",
  maxDuration: 1200,
  retry: { maxAttempts: 1 },
  run: async (input: VideoRequest) => {
    const { creationId, orgId, credits, kind, model, prompt, duration, aspectRatio, sourceKey } = input;
    const db = videoDb();
    try {
      if (!process.env.AI_GATEWAY_API_KEY) throw new AbortTaskRunError("AI_GATEWAY_API_KEY is missing.");
      if (kind === "motion" && (!sourceKey || model !== MOTION_MODEL)) throw new AbortTaskRunError("Motion transfer needs a source clip and HappyWan.");
      if (kind !== "motion" && !(model in VIDEO_MODELS)) throw new AbortTaskRunError("Unsupported video model.");
      await db.query("UPDATE creations SET status = 'generating', updated_at = now() WHERE id = $1", [creationId]);

      // Inspect the uploaded source before giving the model a short-lived private-bucket URL.
      let inputReferences: { data: string; mediaType: string }[] | undefined;
      let imageUrl: string | undefined;
      if (kind === "motion" && sourceKey) {
        if (sourceKey !== `uploads/${orgId}/${creationId}.mp4`) throw new AbortTaskRunError("Invalid source clip key.");
        const { bucket, client } = videoStorage();
        const source = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: sourceKey }));
        if (!source.ContentLength || source.ContentLength > 50_000_000 || source.ContentType !== "video/mp4") throw new AbortTaskRunError("Source must be an MP4 under 50 MB.");
        inputReferences = [{ data: await videoPlaybackUrl(sourceKey), mediaType: "video/mp4" }];
      }
      if (kind === "image-video" && sourceKey) {
        if (sourceKey !== `uploads/${orgId}/${creationId}.png`) throw new AbortTaskRunError("Invalid source image key.");
        const { bucket, client } = videoStorage();
        const source = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: sourceKey }));
        if (!source.ContentLength || source.ContentLength > 20_000_000 || source.ContentType !== "image/png") throw new AbortTaskRunError("Source must be a PNG under 20 MB.");
        imageUrl = await videoPlaybackUrl(sourceKey);
      }

      logger.info("Generating creation", { creationId, kind, model, duration });
      const { video } = await generateVideo({
        model,
        prompt: kind === "motion" ? `Use the reference clip's movement, timing, and camera path. Rebuild the scene as follows: ${prompt}` : imageUrl ? { image: imageUrl, text: prompt } : prompt,
        duration,
        aspectRatio: kind === "motion" ? "adaptive" : aspectRatio,
        resolution: kind === "motion" ? "1280x720" : VIDEO_MODELS[model].resolution,
        inputReferences,
      });

      const key = `creations/${orgId}/${creationId}.mp4`;
      const { client, bucket } = videoStorage();
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: video.uint8Array, ContentType: video.mediaType || "video/mp4" }));
      await db.query("UPDATE creations SET status = 'completed', object_key = $2, media_type = $3, updated_at = now() WHERE id = $1", [creationId, key, video.mediaType || "video/mp4"]);
      return { creationId };
    } catch (error) {
      await db.query("UPDATE creations SET status = 'failed', error = $2, updated_at = now() WHERE id = $1", [creationId, error instanceof Error ? error.message.slice(0, 1000) : "Generation failed"]);
      await refundCredits(orgId, credits, creationId);
      throw error;
    }
  },
});
