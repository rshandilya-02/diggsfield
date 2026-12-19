import { experimental_generateVideo as generateVideo } from "ai";
import { AbortTaskRunError, logger, task } from "@trigger.dev/sdk";

type VideoRequest = {
  prompt: string;
  duration: number;
  aspectRatio: "16:9" | "9:16" | "1:1";
};

export const generateVideoTask = task({
  id: "generate-video",
  maxDuration: 600,
  retry: { maxAttempts: 1 },
  run: async ({ prompt, duration, aspectRatio }: VideoRequest) => {
    if (!process.env.AI_GATEWAY_API_KEY) {
      throw new AbortTaskRunError("AI_GATEWAY_API_KEY is missing from the Trigger.dev environment.");
    }
    if (!prompt.trim() || prompt.length > 2000 || !Number.isInteger(duration) || duration < 2 || duration > 12 || !["16:9", "9:16", "1:1"].includes(aspectRatio)) {
      throw new AbortTaskRunError("Invalid video settings.");
    }

    logger.info("Generating video", { duration, aspectRatio });
    const { video } = await generateVideo({
      model: "bytedance/seedance-v1.0-pro-fast",
      prompt,
      duration,
      aspectRatio,
      resolution: "854x480",
    });
    if (video.uint8Array.byteLength > 7_000_000) {
      throw new AbortTaskRunError("Video is too large for the temporary Trigger.dev output. Configure object storage for larger clips.");
    }
    return { base64: video.base64, mediaType: video.mediaType || "video/mp4" };
  },
});
