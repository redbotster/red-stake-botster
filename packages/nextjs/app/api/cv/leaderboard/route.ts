import { NextResponse } from "next/server";
import { getDb, weiSecondsToBotster } from "~~/utils/db";

export const revalidate = 30;

export async function GET() {
  const sql = getDb();

  const rows = await sql`
    SELECT
      wallet,
      balance + accrual_rate * EXTRACT(EPOCH FROM (NOW() - last_accrued_at))::NUMERIC AS total_botster_raw,
      accrual_rate,
      total_earned + accrual_rate * EXTRACT(EPOCH FROM (NOW() - last_accrued_at))::NUMERIC AS total_earned_raw
    FROM conviction_balances
    ORDER BY total_botster_raw DESC
    LIMIT 50
  `;

  const leaderboard = rows.map((r, i) => ({
    rank: i + 1,
    wallet: r.wallet,
    botster: weiSecondsToBotster(BigInt(Math.floor(Number(r.total_botster_raw)))),
    accrualRate: r.accrual_rate,
  }));

  return NextResponse.json(leaderboard);
}
