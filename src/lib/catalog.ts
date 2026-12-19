export const CREDIT_DOLLARS = 0.001;
export const MARKUP = 1.5;
export const TEAM_MONTHLY_CREDITS = 50000;

export const VIDEO_MODELS = {
  "bytedance/seedance-v1.0-pro-fast": { label: "Seedance Fast", seconds: [2, 4, 6, 8, 10, 12], pricePerSecond: 0.0097, resolution: "854x480", audio: false },
  "spacexai/grok-imagine-video-1.5-lite": { label: "Grok Imagine Lite", seconds: [2, 4, 6, 8, 10, 12], pricePerSecond: 0.02, resolution: "854x480", audio: true },
  "alibaba/happywan": { label: "HappyWan", seconds: [4, 6, 8, 10, 12], pricePerSecond: 0.05, resolution: "854x480", audio: true },
} as const;
export type VideoModelId = keyof typeof VIDEO_MODELS;

export const MOTION_MODEL = "alibaba/happywan";
export const MOTION_COST_PER_SECOND = 0.1; // HappyWan 720p reference-to-video
export const IMAGE_MODELS = {
  "recraft/recraft-v4.1-flash": { label: "Recraft Flash", cost: 0.007 },
  "bfl/flux-3-image-klein": { label: "FLUX Klein", cost: 0.009 },
} as const;
export type ImageModelId = keyof typeof IMAGE_MODELS;
export const SPEECH_MODEL = "openai/tts-1";
export const SPEECH_COST_PER_CHARACTER = 0.000015;

export function creditsForCost(providerDollars: number) {
  return Math.max(1, Math.ceil((providerDollars * MARKUP) / CREDIT_DOLLARS));
}

export function videoQuote(model: VideoModelId, duration: number) {
  return creditsForCost(VIDEO_MODELS[model].pricePerSecond * duration);
}
export function motionQuote(duration: number) {
  return creditsForCost(MOTION_COST_PER_SECOND * duration);
}
export function imageQuote(model: ImageModelId) {
  return creditsForCost(IMAGE_MODELS[model].cost);
}
export function speechQuote(characters: number) {
  return creditsForCost(SPEECH_COST_PER_CHARACTER * characters);
}
