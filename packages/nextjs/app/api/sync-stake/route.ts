import { NextRequest, NextResponse } from "next/server";
import { getDb } from "~~/utils/db";

export async function POST(req: NextRequest) {
  const { wallet, totalStaked } = await req.json();

  if (!wallet || totalStaked === undefined) {
    return NextResponse.json({ error: "Missing wallet or totalStaked" }, { status: 400 });
  }

  const sql = getDb();
  const w = wallet.toLowerCase();
  const rate = totalStaked.toString();

  // Upsert: materialize pending conviction, then update accrual_rate
  await sql`
    INSERT INTO conviction_balances (wallet, accrual_rate, last_accrued_at)
    VALUES (${w}, ${rate}, NOW())
    ON CONFLICT (wallet) DO UPDATE SET
      balance = conviction_balances.balance +
        conviction_balances.accrual_rate *
        EXTRACT(EPOCH FROM (NOW() - conviction_balances.last_accrued_at))::NUMERIC,
      total_earned = conviction_balances.total_earned +
        conviction_balances.accrual_rate *
        EXTRACT(EPOCH FROM (NOW() - conviction_balances.last_accrued_at))::NUMERIC,
      accrual_rate = ${rate},
      last_accrued_at = NOW()
  `;

  return NextResponse.json({ ok: true });
}
