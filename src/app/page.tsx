import Link from "next/link";
import { Show, SignInButton, SignUpButton, UserButton, OrganizationSwitcher } from "@clerk/nextjs";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { StudioCreator } from "@/components/studio-creator";

export const instant = false;
const modes = [
  { screen: "video", title: "Video", description: "Turn a prompt into a cinematic clip.", image: 0 },
  { screen: "image-video", title: "Image to video", description: "Animate your own still image.", image: 3 },
  { screen: "motion", title: "Motion transfer", description: "Rebuild a shot from your own clip.", image: 4 },
  { screen: "image", title: "Image", description: "Make a polished still for your project.", image: 8 },
  { screen: "speech", title: "Voice", description: "Create spoken audio from a script.", image: 1 },
] as const;

function Header({ screen }: { screen: string }) {
  return <header className="topbar"><Link href="/" className="brand"><span>◉</span> Diggsfield</Link><nav><Link href="/" className={screen === "explore" ? "selected" : ""}>Explore</Link>{modes.map(mode => <Link key={mode.screen} href={`/?screen=${mode.screen}`} className={screen === mode.screen ? "selected" : ""}>{mode.title}</Link>)}</nav><div className="top-actions"><Link href="/billing"><Button variant="secondary" size="sm">Team plan</Button></Link><Suspense fallback={null}><Show when="signed-out"><SignInButton><Button variant="secondary" size="sm">Sign in</Button></SignInButton><SignUpButton><Button size="sm">Sign up</Button></SignUpButton></Show><Show when="signed-in"><OrganizationSwitcher hidePersonal afterCreateOrganizationUrl="/?screen=video" afterSelectOrganizationUrl="/?screen=video" /><UserButton /></Show></Suspense></div></header>;
}

function Explore() {
  return <main className="explore explore-functional"><div className="explore-heading"><span>DIGGSFIELD</span><h1>Create together, from first idea to final frame.</h1><p>Video, motion transfer, images, and voice in one team workspace.</p></div><div className="feature-grid">{modes.slice(0,3).map(mode => <Link key={mode.screen} href={`/?screen=${mode.screen}`} className="feature real-feature" style={{ backgroundPosition: `${(mode.image % 4) * 33.333}% ${Math.floor(mode.image / 4) * 50}%` }}><span>{mode.title}</span></Link>)}</div><div className="section-heading">CREATE</div><div className="mode-grid">{modes.map(mode => <Link href={`/?screen=${mode.screen}`} key={mode.screen} className="mode"><strong>{mode.title}</strong><small>{mode.description}</small></Link>)}</div><div className="section-heading">CINEMATIC IDEAS</div><div className="trending">{[1,2,3,5,6,9].map(i => <Link href="/?screen=video" key={i} className="tile real-tile" style={{ backgroundPosition: `${(i % 4) * 33.333}% ${Math.floor(i / 4) * 50}%` }}><strong>CREATE YOUR SHOT</strong></Link>)}</div></main>;
}

export default async function Home({ searchParams }: { searchParams: Promise<{ screen?: string }> }) {
  const { screen } = await searchParams;
  const active = modes.find(mode => mode.screen === screen)?.screen ?? "explore";
  return <div className="app"><Header screen={active} />{active === "explore" ? <Explore /> : <StudioCreator key={active} kind={active} />}</div>;
}
