import { neon } from "@neondatabase/serverless";

export function getDb() {
  const sql = neon(process.env.DATABASE_URL!);
  return sql;
}

// 20M RED staked for 24h = 1M BOTSTER
// DIVISOR = 20 * 86400 * 1e18 = 1,728,000 * 1e18
export const BOTSTER_DIVISOR = BigInt("1728000000000000000000000");

export function weiSecondsToBotster(weiSeconds: bigint): number {
  return Number((weiSeconds * 1000000n) / BOTSTER_DIVISOR) / 1000000;
}
