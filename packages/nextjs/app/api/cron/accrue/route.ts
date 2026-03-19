import { NextRequest, NextResponse } from "next/server";
import { getDb } from "~~/utils/db";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sql = getDb();

  // Materialize pending conviction for all stakers with active stakes
  const result = await sql`
    UPDATE conviction_balances
    SET
      balance = balance + accrual_rate * EXTRACT(EPOCH FROM (NOW() - last_accrued_at))::NUMERIC,
      total_earned = total_earned + accrual_rate * EXTRACT(EPOCH FROM (NOW() - last_accrued_at))::NUMERIC,
      last_accrued_at = NOW()
    WHERE accrual_rate > 0
    RETURNING wallet
  `;

  return NextResponse.json({ accrued: result.length });
}
