import { NextRequest, NextResponse } from "next/server";
import { getDb, weiSecondsToBotster } from "~~/utils/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ wallet: string }> }) {
  const { wallet } = await params;
  const sql = getDb();

  const rows = await sql`
    SELECT balance, last_accrued_at, accrual_rate, total_earned, total_spent
    FROM conviction_balances
    WHERE wallet = ${wallet.toLowerCase()}
  `;

  if (rows.length === 0) {
    return NextResponse.json({ wallet, botster: 0, accrualRate: "0", totalEarned: 0 });
  }

  const row = rows[0];
  const now = Date.now() / 1000;
  const lastAccrued = new Date(row.last_accrued_at).getTime() / 1000;
  const elapsed = now - lastAccrued;
  const pendingWeiSec = BigInt(row.accrual_rate) * BigInt(Math.floor(elapsed));
  const totalWeiSec = BigInt(row.balance) + pendingWeiSec;

  return NextResponse.json({
    wallet,
    botster: weiSecondsToBotster(totalWeiSec),
    accrualRate: row.accrual_rate,
    totalEarned: weiSecondsToBotster(BigInt(row.total_earned) + pendingWeiSec),
  });
}
