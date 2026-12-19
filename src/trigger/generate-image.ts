import { generateImage } from "ai";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { task } from "@trigger.dev/sdk";
import { videoDb } from "@/lib/video-db";
import { videoStorage } from "@/lib/video-storage";
import { refundCredits } from "@/lib/credits";
import { IMAGE_MODELS, type ImageModelId } from "@/lib/catalog";

export const generateImageTask = task({
  id: "generate-image",
  maxDuration: 300,
  retry: { maxAttempts: 1 },
  run: async ({ creationId, orgId, credits, model, prompt }: { creationId: string; orgId: string; credits: number; model: ImageModelId; prompt: string }) => {
    const db = videoDb();
    try {
      if (!(model in IMAGE_MODELS)) throw new Error("Unsupported image model.");
      await db.query("UPDATE creations SET status = 'generating', updated_at = now() WHERE id = $1", [creationId]);
      const { image } = await generateImage({ model, prompt });
      const key = `creations/${orgId}/${creationId}.png`;
      const { client, bucket } = videoStorage();
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: image.uint8Array, ContentType: image.mediaType || "image/png" }));
      await db.query("UPDATE creations SET status = 'completed', object_key = $2, media_type = $3, updated_at = now() WHERE id = $1", [creationId, key, image.mediaType || "image/png"]);
      return { creationId };
    } catch (error) {
      await db.query("UPDATE creations SET status = 'failed', error = $2, updated_at = now() WHERE id = $1", [creationId, error instanceof Error ? error.message.slice(0, 1000) : "Generation failed"]);
      await refundCredits(orgId, credits, creationId);
      throw error;
    }
  },
});
