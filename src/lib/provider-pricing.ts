import { creditsForCost } from "@/lib/catalog";

type GatewayModel = {
  id: string;
  pricing?: {
    video_duration_pricing?: { resolution?: string; cost_per_second?: string }[];
    image?: string;
    speech_input_character_cost?: string;
  };
};

let cache: { expires: number; models: GatewayModel[] } | null = null;
async function models() {
  if (cache && cache.expires > Date.now()) return cache.models;
  const response = await fetch("https://ai-gateway.vercel.sh/v1/models", { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Could not check provider pricing.");
  const body = await response.json() as { data: GatewayModel[] };
  if (!Array.isArray(body.data)) throw new Error("Provider pricing is unavailable.");
  cache = { expires: Date.now() + 30 * 60_000, models: body.data };
  return body.data;
}

export async function liveQuote(kind: "video" | "image-video" | "motion" | "image" | "speech", modelId: string, units: number) {
  const model = (await models()).find(item => item.id === modelId);
  if (!model?.pricing) throw new Error("Model pricing is unavailable.");
  let providerCost: number;
  if (kind === "video" || kind === "image-video" || kind === "motion") {
    const resolution = kind === "motion" ? "720p" : "480p";
    const rates = model.pricing.video_duration_pricing?.filter(rate => rate.resolution === resolution && Number.isFinite(Number(rate.cost_per_second))) ?? [];
    if (!rates.length) throw new Error("Video pricing is unavailable.");
    providerCost = Math.max(...rates.map(rate => Number(rate.cost_per_second))) * units;
  } else if (kind === "image") providerCost = Number(model.pricing.image);
  else providerCost = Number(model.pricing.speech_input_character_cost) * units;
  if (!Number.isFinite(providerCost) || providerCost <= 0) throw new Error("Model pricing is unavailable.");
  return creditsForCost(providerCost);
}
