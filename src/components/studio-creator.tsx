"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth, useClerk, useOrganization } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { IMAGE_MODELS, MOTION_MODEL, SPEECH_MODEL, VIDEO_MODELS, imageQuote, motionQuote, speechQuote, videoQuote, type ImageModelId, type VideoModelId } from "@/lib/catalog";

type Kind = "video" | "image-video" | "motion" | "image" | "speech";
type Creation = { id: string; kind: Kind; model: string; prompt: string; duration: number | null; status: "queued" | "generating" | "completed" | "failed"; error: string | null; credits_charged: number; created_at: string };
type Workspace = { creations: Creation[]; balance: number; teamActive: boolean };
const copy: Record<Kind, { title: string; description: string; placeholder: string }> = {
  video: { title: "Create video", description: "Build a new scene from a prompt with your choice of video model.", placeholder: "A cinematic tracking shot through a rain-soaked city at night…" },
  "image-video": { title: "Image to video", description: "Upload a PNG still and describe how it should move.", placeholder: "Slow camera push-in as the scene comes alive…" },
  motion: { title: "Motion transfer", description: "Upload an MP4. HappyWan uses its movement and camera path to rebuild the scene you describe.", placeholder: "Keep the movement, but place the performer in a lush alien forest…" },
  image: { title: "Create image", description: "Generate a still with Recraft or FLUX.", placeholder: "An editorial portrait lit by soft violet studio light…" },
  speech: { title: "Create voice", description: "Turn a short script into spoken audio with OpenAI TTS.", placeholder: "Write the words you want spoken…" },
};

function Result({ item }: { item: Creation }) {
  if (item.status !== "completed") return <div className="creation-result"><h2>{item.status === "failed" ? "Generation failed" : "Creating…"}</h2><p>{item.status === "failed" ? item.error || "Credits have been refunded." : "You can leave this page. The result will appear in team history."}</p></div>;
  const src = `/api/creations/${item.id}/file`;
  return <div className="creation-result"><h2>Ready to use</h2>{item.kind === "image" ? <img src={src} alt={item.prompt} /> : item.kind === "speech" ? <audio src={src} controls /> : <video src={src} controls playsInline />}<a href={src} target="_blank" rel="noreferrer"><Button variant="secondary">Open file</Button></a></div>;
}

export function StudioCreator({ kind }: { kind: Kind }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { organization } = useOrganization();
  const clerk = useClerk();
  const [prompt, setPrompt] = useState("");
  const [duration, setDuration] = useState(4);
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [model, setModel] = useState<string>(kind === "image" ? Object.keys(IMAGE_MODELS)[0] : kind === "motion" ? MOTION_MODEL : kind === "speech" ? SPEECH_MODEL : Object.keys(VIDEO_MODELS)[0]);
  const [source, setSource] = useState<File | null>(null);
  const [workspace, setWorkspace] = useState<Workspace>({ creations: [], balance: 0, teamActive: false });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const response = await fetch("/api/creations", { cache: "no-store" });
    if (response.ok) setWorkspace(await response.json());
  }, []);
  useEffect(() => { if (isSignedIn && organization) void refresh(); }, [isSignedIn, organization, refresh]);
  useEffect(() => {
    if (!workspace.creations.some(c => c.status === "queued" || c.status === "generating")) return;
    const timer = setInterval(() => void refresh(), 3000);
    return () => clearInterval(timer);
  }, [workspace.creations, refresh]);

  const quote = kind === "video" || kind === "image-video" ? videoQuote(model as VideoModelId, duration) : kind === "motion" ? motionQuote(duration) : kind === "image" ? imageQuote(model as ImageModelId) : speechQuote(prompt.length);
  const selected = workspace.creations.find(c => c.id === selectedId) ?? null;
  async function create() {
    if (!isSignedIn) { clerk.openSignIn({ fallbackRedirectUrl: `/?screen=${kind}` }); return; }
    if (!organization) { clerk.openCreateOrganization(); return; }
    if (!workspace.teamActive) { window.location.href = "/billing"; return; }
    setBusy(true); setError("");
    try {
      const payload = { kind, prompt: prompt.trim(), duration, aspectRatio, model };
      const body = kind === "motion" || kind === "image-video" ? (() => { const form = new FormData(); Object.entries(payload).forEach(([key, value]) => form.set(key, String(value))); if (source) form.set("source", source); return form; })() : JSON.stringify(payload);
      const response = await fetch("/api/creations", { method: "POST", headers: kind === "motion" || kind === "image-video" ? undefined : { "Content-Type": "application/json" }, body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start generation.");
      setSelectedId(data.creationId);
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not start generation."); }
    finally { setBusy(false); }
  }

  return <div className="studio studio-functional">
    <aside className="sidebar creator-sidebar">
      <div className="studio-tabs"><strong>{copy[kind].title}</strong></div>
      <p className="creator-intro">{copy[kind].description}</p>
      {kind === "motion" && <label className="upload-field">Source MP4, up to 50 MB<input type="file" accept="video/mp4" onChange={e => setSource(e.target.files?.[0] ?? null)} /><small>{source?.name || "Choose a clip"}</small></label>}
      {kind === "image-video" && <label className="upload-field">Start image, PNG up to 20 MB<input type="file" accept="image/png" onChange={e => setSource(e.target.files?.[0] ?? null)} /><small>{source?.name || "Choose an image"}</small></label>}
      <label className="creator-label">{kind === "speech" ? "Script" : "Prompt"}<Textarea value={prompt} onChange={e => setPrompt(e.target.value)} maxLength={kind === "speech" ? 3000 : 2000} placeholder={copy[kind].placeholder} /></label>
      {(kind === "video" || kind === "image-video") && <label className="creator-label">Model<select value={model} onChange={e => setModel(e.target.value)}>{Object.entries(VIDEO_MODELS).map(([id, item]) => <option key={id} value={id}>{item.label}{item.audio ? " · audio" : ""}</option>)}</select></label>}
      {kind === "image" && <label className="creator-label">Model<select value={model} onChange={e => setModel(e.target.value)}>{Object.entries(IMAGE_MODELS).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}</select></label>}
      {(kind === "video" || kind === "image-video" || kind === "motion") && <div className="creator-settings"><label>Length<select value={duration} onChange={e => setDuration(Number(e.target.value))}>{(kind === "motion" ? [4,6,8,10,12] : VIDEO_MODELS[model as VideoModelId].seconds).map(n => <option key={n} value={n}>{n}s</option>)}</select></label>{kind !== "motion" && <label>Frame<select value={aspectRatio} onChange={e => setAspectRatio(e.target.value)}><option>16:9</option><option>9:16</option><option>1:1</option></select></label>}</div>}
      <p className="cost-note">About {quote} credits · {workspace.balance} available</p>
      <Button className="generate" disabled={!isLoaded || busy || (isSignedIn && (!prompt.trim() || ((kind === "motion" || kind === "image-video") && !source)))} onClick={create}>{busy ? "Starting…" : workspace.teamActive ? "Generate" : "View Team plan"}</Button>
      {error && <p role="alert" className="video-error">{error}</p>}
      <Link href="/billing" className="billing-link">Team billing and credits →</Link>
    </aside>
    <main className="workspace creator-workspace"><div className="workspace-tabs"><span className="current">{copy[kind].title}</span><span>{organization?.name ?? "Choose a team"}</span></div>
      {selected ? <Result item={selected} /> : <div className="creator-empty"><div className="creator-empty-image"/><div><h1>{copy[kind].title}</h1><p>{copy[kind].description}</p></div></div>}
      <section className="video-history"><h2>Team history</h2>{workspace.creations.length ? <div className="creation-grid">{workspace.creations.map(c => <button className="creation-card" key={c.id} onClick={() => setSelectedId(c.id)}>{c.status === "completed" && c.kind === "image" ? <img className="creation-card-art" src={`/api/creations/${c.id}/file`} alt="" /> : c.status === "completed" && c.kind !== "speech" ? <video className="creation-card-art" src={`/api/creations/${c.id}/file`} preload="metadata" muted /> : <span className={`creation-card-art art-${c.kind}`} />}<strong>{c.prompt}</strong><small>{c.kind} · {c.status} · {c.credits_charged} credits</small></button>)}</div> : <p>No creations yet. Your team’s work will appear here.</p>}</section>
    </main>
  </div>;
}
