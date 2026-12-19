import { auth as clerkAuth } from "@clerk/nextjs/server";
import { videoDb } from "@/lib/video-db";
import { videoPlaybackUrl } from "@/lib/video-storage";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { userId, orgId } = await clerkAuth();
  if (!userId) return Response.json({ error: "Sign in to view creations." }, { status: 401 });
  if (!orgId) return Response.json({ error: "Choose a team." }, { status: 403 });
  const { id } = await context.params;
  const { rows } = await videoDb().query("SELECT object_key FROM creations WHERE id = $1 AND org_id = $2 AND status = 'completed'", [id, orgId]);
  if (!rows[0]?.object_key) return Response.json({ error: "Creation not found." }, { status: 404 });
  return Response.redirect(await videoPlaybackUrl(rows[0].object_key), 307);
}
