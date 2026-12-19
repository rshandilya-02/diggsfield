"use client";

import { useState } from "react";
import Link from "next/link";
import { useRealtimeRun } from "@trigger.dev/react-hooks";
import type { generateVideoTask } from "@/trigger/generate-video";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

function VideoRun({ runId, accessToken }: { runId: string; accessToken: string }) {
  const { run, error } = useRealtimeRun<typeof generateVideoTask>(runId, { accessToken });
  if (error) return <div className="result-video"><p role="alert" className="video-error">Unable to load video status: {error.message}</p></div>;
  if (!run || run.status !== "COMPLETED") {
    const failed = run && ["FAILED", "CRASHED", "CANCELED", "SYSTEM_FAILURE", "TIMED_OUT", "EXPIRED"].includes(run.status);
    return <div className="result-video"><h1>{failed ? "Generation failed" : "Generating your video"}</h1><p>{failed ? "Open the run in Trigger.dev to inspect the error." : `Task status: ${run?.status ?? "Connecting…"}`}</p><a href={`https://cloud.trigger.dev/projects/v3/proj_fqwpfohenytgtqotxnpt/runs/${runId}`} target="_blank" rel="noreferrer">View run in Trigger.dev ↗</a></div>;
  }
  const output = run.output;
  if (!output?.base64) return <div className="result-video"><p role="alert">The task completed without a video.</p></div>;
  const url = `data:${output.mediaType};base64,${output.base64}`;
  return <div className="result-video"><h1>Your video</h1><video src={url} controls playsInline /><a href={url} download="diggsfield-video.mp4"><Button variant="secondary">Download video</Button></a></div>;
}

export function VideoCreator() {
  const [prompt, setPrompt] = useState("");
  const [duration, setDuration] = useState(4);
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [run, setRun] = useState<{ runId: string; accessToken: string } | null>(null);

  async function generate() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/video", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt, duration, aspectRatio }) });
      if (!response.ok) { const data = await response.json(); throw new Error(data.error || "Generation failed."); }
      setRun(await response.json());
    } catch (e) { setError(e instanceof Error ? e.message : "Generation failed."); }
    finally { setBusy(false); }
  }

  return <div className="studio"><aside className="sidebar"><div className="studio-tabs"><Link href="/?screen=create">Create Video</Link><span>Edit Video</span></div><div className="selected-preset"><strong>GENERAL</strong><small>Seedance v1.0 Pro Fast</small></div><div className="prompt-box"><small>Prompt</small><Textarea value={prompt} onChange={e=>setPrompt(e.target.value)} maxLength={2000} placeholder="Describe the video you want to create" /></div><div className="model"><small>Model</small><strong>Seedance v1.0 Pro Fast</strong></div><div className="settings"><label>Duration <select value={duration} onChange={e=>setDuration(Number(e.target.value))}>{[2,4,6,8,10,12].map(n=><option key={n} value={n}>{n}s</option>)}</select></label><label>Ratio <select value={aspectRatio} onChange={e=>setAspectRatio(e.target.value)}><option>16:9</option><option>9:16</option><option>1:1</option></select></label><Badge variant="secondary">480p</Badge></div><p className="cost-note">From $0.0097/sec · estimated {`$${(duration * 0.0097).toFixed(4)}`}</p><Button className="generate" disabled={busy || !prompt.trim()} onClick={generate}>{busy ? "Starting task…" : "Generate video"}</Button>{error && <p role="alert" className="video-error">{error}</p>}</aside><main className="workspace create"><div className="workspace-tabs"><span className="current">◫ &nbsp;Create video</span></div>{run ? <VideoRun {...run} /> : <div className="create-content"><h1>MAKE VIDEOS IN ONE CLICK</h1><p>Describe your scene, choose the length and framing, then generate a video with Seedance.</p><div className="steps"><div><div className="step-art upload">✎<strong>WRITE A PROMPT</strong><small>Describe the action, setting and camera movement</small></div><h3>DESCRIBE</h3><p>Be specific about the motion you want to see.</p></div><div><div className="step-art choose"><i/><i/><i/></div><h3>CHOOSE SETTINGS</h3><p>Select duration and aspect ratio.</p></div><div><div className="step-art video"><span>▶</span></div><h3>GET VIDEO</h3><p>Preview and download your generated clip.</p></div></div></div>}</main></div>;
}
