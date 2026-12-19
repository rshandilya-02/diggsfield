import { Pool } from "pg";

export type CreationRecord = {
  id: string;
  org_id: string;
  user_id: string;
  kind: "video" | "image-video" | "motion" | "image" | "speech";
  model: string;
  prompt: string;
  duration: number;
  aspect_ratio: string;
  status: "queued" | "generating" | "completed" | "failed";
  run_id: string | null;
  object_key: string | null;
  media_type: string | null;
  error: string | null;
  credits_charged: number;
  created_at: Date;
  updated_at: Date;
};

const globalForPool = globalThis as typeof globalThis & { videoPool?: Pool };

export function videoDb() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return globalForPool.videoPool ??= new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 5 });
}
