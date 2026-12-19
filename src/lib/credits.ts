import { videoDb } from "@/lib/video-db";

export async function grantCredits(orgId: string, amount: number, reference: string) {
  const client = await videoDb().connect();
  try {
    await client.query("BEGIN");
    await client.query("INSERT INTO org_credit_accounts (org_id) VALUES ($1) ON CONFLICT DO NOTHING", [orgId]);
    const inserted = await client.query("INSERT INTO org_credit_ledger (org_id, amount, reason, reference) VALUES ($1, $2, 'subscription', $3) ON CONFLICT (reference) DO NOTHING RETURNING id", [orgId, amount, reference]);
    if (inserted.rowCount) await client.query("UPDATE org_credit_accounts SET balance = balance + $2, updated_at = now() WHERE org_id = $1", [orgId, amount]);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

export async function reserveCredits(orgId: string, amount: number, creationId: string) {
  const client = await videoDb().connect();
  try {
    await client.query("BEGIN");
    await client.query("INSERT INTO org_credit_accounts (org_id) VALUES ($1) ON CONFLICT DO NOTHING", [orgId]);
    const debited = await client.query("UPDATE org_credit_accounts SET balance = balance - $2, updated_at = now() WHERE org_id = $1 AND balance >= $2 RETURNING balance", [orgId, amount]);
    if (!debited.rowCount) { await client.query("ROLLBACK"); return false; }
    await client.query("INSERT INTO org_credit_ledger (org_id, amount, reason, reference) VALUES ($1, $2, 'generation', $3)", [orgId, -amount, `charge:${creationId}`]);
    await client.query("COMMIT");
    return true;
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

export async function refundCredits(orgId: string, amount: number, creationId: string) {
  const client = await videoDb().connect();
  try {
    await client.query("BEGIN");
    const inserted = await client.query("INSERT INTO org_credit_ledger (org_id, amount, reason, reference) VALUES ($1, $2, 'refund', $3) ON CONFLICT (reference) DO NOTHING RETURNING id", [orgId, amount, `refund:${creationId}`]);
    if (inserted.rowCount) await client.query("UPDATE org_credit_accounts SET balance = balance + $2, updated_at = now() WHERE org_id = $1", [orgId, amount]);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}
