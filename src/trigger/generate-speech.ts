import { generateSpeech, gateway } from "ai";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { task } from "@trigger.dev/sdk";
import { videoDb } from "@/lib/video-db";
import { videoStorage } from "@/lib/video-storage";
import { refundCredits } from "@/lib/credits";
import { SPEECH_MODEL } from "@/lib/catalog";

export const generateSpeechTask = task({
  id: "generate-speech",
  maxDuration: 300,
  retry: { maxAttempts: 1 },
  run: async ({ creationId, orgId, credits, text }: { creationId: string; orgId: string; credits: number; text: string }) => {
    const db = videoDb();
    try {
      await db.query("UPDATE creations SET status = 'generating', updated_at = now() WHERE id = $1", [creationId]);
      const { audio } = await generateSpeech({ model: gateway.speech(SPEECH_MODEL), text, voice: "alloy" });
      const key = `creations/${orgId}/${creationId}.mp3`;
      const { client, bucket } = videoStorage();
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: audio.uint8Array, ContentType: audio.mediaType || "audio/mpeg" }));
      await db.query("UPDATE creations SET status = 'completed', object_key = $2, media_type = $3, updated_at = now() WHERE id = $1", [creationId, key, audio.mediaType || "audio/mpeg"]);
      return { creationId };
    } catch (error) {
      await db.query("UPDATE creations SET status = 'failed', error = $2, updated_at = now() WHERE id = $1", [creationId, error instanceof Error ? error.message.slice(0, 1000) : "Generation failed"]);
      await refundCredits(orgId, credits, creationId);
      throw error;
    }
  },
});
