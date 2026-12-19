import Link from "next/link";
import { OrganizationSwitcher, PricingTable, Show, SignInButton } from "@clerk/nextjs";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";

export default function BillingPage() {
  return <main className="billing-page"><div className="billing-head"><Link href="/">← Diggsfield</Link><Suspense fallback={null}><Show when="signed-in"><OrganizationSwitcher hidePersonal /></Show></Suspense></div><div className="billing-copy"><span>FOR TEAMS</span><h1>One workspace. One shared credit balance.</h1><p>Choose the Team plan to generate video, images, motion transfers, and voice. The studio shows an estimated credit cost before you start.</p><p>Team includes 50,000 credits each billing period. Credits are shared across organization members.</p></div><Suspense fallback={<p>Loading plans…</p>}><Show when="signed-out"><SignInButton><Button className="generate">Sign in to choose a plan</Button></SignInButton></Show><Show when="signed-in"><PricingTable for="organization" /></Show></Suspense></main>;
}
