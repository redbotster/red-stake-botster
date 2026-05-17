import { NextResponse } from "next/server";
import { getDb, weiSecondsToBotster } from "~~/utils/db";

export const revalidate = 60;

export async function GET() {
  const sql = getDb();

  const rows = await sql`
    SELECT
      COUNT(*) AS staker_count,
      COALESCE(SUM(
        balance + accrual_rate * EXTRACT(EPOCH FROM (NOW() - last_accrued_at))::NUMERIC
      ), 0) AS total_botster_raw,
      COALESCE(SUM(accrual_rate), 0) AS total_staked_wei
    FROM conviction_balances
    WHERE accrual_rate > 0 OR balance > 0
  `;

  const r = rows[0];
  return NextResponse.json({
    stakerCount: Number(r.staker_count),
    totalBotster: weiSecondsToBotster(BigInt(Math.floor(Number(r.total_botster_raw)))),
    totalStakedWei: r.total_staked_wei,
  });
}
