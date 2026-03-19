"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Address } from "@scaffold-ui/components";
import type { NextPage } from "next";
import { formatEther, parseEther } from "viem";
import { base } from "viem/chains";
import { useAccount } from "wagmi";
import { ConvictionCounter } from "~~/components/ConvictionCounter";
import { useDeployedContractInfo, useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

const CONTRACT_NAME = "RedBotsterStaking";
const MAX_UINT256 = 2n ** 256n - 1n;

type StakeInfo = { amount: bigint; stakedAt: bigint };
type LeaderEntry = { rank: number; wallet: string; botster: number };

const Home: NextPage = () => {
  const { address } = useAccount();
  const [stakeAmount, setStakeAmount] = useState("");
  const [botster, setBotster] = useState(0);
  const [accrualRate, setAccrualRate] = useState("0");
  const [leaderboard, setLeaderboard] = useState<LeaderEntry[]>([]);
  const [stats, setStats] = useState({ stakerCount: 0, totalBotster: 0, totalStakedWei: "0" });

  // Get staking contract address for approval
  const { data: stakingContractData } = useDeployedContractInfo(CONTRACT_NAME);
  const stakingAddress = stakingContractData?.address;

  // Read user's stakes
  const { data: stakes } = useScaffoldReadContract({
    contractName: CONTRACT_NAME,
    functionName: "getStakes",
    args: [address],
  });

  // Read user's total staked
  const { data: userTotalStaked } = useScaffoldReadContract({
    contractName: CONTRACT_NAME,
    functionName: "getUserTotalStaked",
    args: [address],
  });

  // Read RED balance
  const { data: redBalance } = useScaffoldReadContract({
    contractName: "REDToken",
    functionName: "balanceOf",
    args: [address],
  });

  // Read RED allowance for the staking contract
  const { data: allowance, refetch: refetchAllowance } = useScaffoldReadContract({
    contractName: "REDToken",
    functionName: "allowance",
    args: [address, stakingAddress],
  });

  // Write: approve RED
  const { writeContractAsync: approveWrite, isPending: approveLoading } = useScaffoldWriteContract({
    contractName: "REDToken",
  });

  // Write: stake
  const { writeContractAsync: stakeWrite, isPending: stakeLoading } = useScaffoldWriteContract({
    contractName: CONTRACT_NAME,
  });

  // Write: unstake
  const { writeContractAsync: unstakeWrite, isPending: unstakeLoading } = useScaffoldWriteContract({
    contractName: CONTRACT_NAME,
  });

  // Fetch BOTSTER from API
  useEffect(() => {
    if (!address) return;
    const fetchConviction = async () => {
      try {
        const res = await fetch(`/api/conviction/${address}`);
        const data = await res.json();
        setBotster(data.botster);
        setAccrualRate(data.accrualRate);
      } catch {
        /* noop */
      }
    };
    fetchConviction();
    const interval = setInterval(fetchConviction, 30000);
    return () => clearInterval(interval);
  }, [address]);

  // Fetch leaderboard + stats
  useEffect(() => {
    fetch("/api/cv/leaderboard")
      .then(r => r.json())
      .then(setLeaderboard)
      .catch(() => {});
    fetch("/api/stats")
      .then(r => r.json())
      .then(setStats)
      .catch(() => {});
  }, []);

  const syncStake = async (newTotalStaked: bigint) => {
    if (!address) return;
    try {
      await fetch("/api/sync-stake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wallet: address, totalStaked: newTotalStaked.toString() }),
      });
    } catch {
      /* noop */
    }
  };

  const handleStake = async () => {
    if (!stakeAmount || !address || !stakingAddress) return;
    const amount = parseEther(stakeAmount);

    // Check if we need approval first
    const currentAllowance = allowance ?? 0n;
    if (currentAllowance < amount) {
      await approveWrite({ functionName: "approve", args: [stakingAddress, MAX_UINT256] });
      await refetchAllowance();
    }

    await stakeWrite({ functionName: "stake", args: [amount] });
    const newTotal = (userTotalStaked || 0n) + amount;
    await syncStake(newTotal);
    setStakeAmount("");
  };

  const handleUnstake = async (index: number) => {
    if (!address || !stakes) return;
    const stakeAmt = (stakes as StakeInfo[])[index].amount;
    await unstakeWrite({ functionName: "unstake", args: [BigInt(index)] });
    const newTotal = (userTotalStaked || 0n) - stakeAmt;
    await syncStake(newTotal);
  };

  const activeStakes = stakes
    ? (stakes as StakeInfo[]).map((s, i) => ({ ...s, index: i })).filter(s => s.amount > 0n)
    : [];

  const totalStakedFormatted =
    stats.totalStakedWei !== "0"
      ? Number(formatEther(BigInt(stats.totalStakedWei))).toLocaleString("en-US", { maximumFractionDigits: 0 })
      : "0";

  const needsApproval =
    stakeAmount && Number(stakeAmount) >= 1000 && (allowance ?? 0n) < parseEther(stakeAmount || "0");

  const isActionPending = stakeLoading || approveLoading;

  return (
    <div className="flex flex-col items-center grow px-4 pb-12">
      {/* Hero */}
      <div className="text-center pt-10 pb-8 max-w-2xl">
        <div className="text-6xl mb-4">&#129438;</div>
        <h1 className="text-4xl md:text-6xl font-black mb-3 leading-tight">
          <span className="text-gradient-red">Stake RED.</span>
          <br />
          <span className="text-gradient-gold">Earn BOTSTER.</span>
        </h1>
        <p className="text-base md:text-lg text-[#fef2f2]/50 max-w-md mx-auto">
          Conviction staking on Base. The longer you hold, the more you earn. Your RED never leaves your control.
        </p>
        <div className="wave-divider w-48 mx-auto mt-6" />
      </div>

      {/* Conviction Counter (connected) */}
      {address && (
        <div className="card-lobster rounded-2xl glow-red w-full max-w-lg mb-8 p-8 text-center">
          <ConvictionCounter botster={botster} accrualRateWei={accrualRate} />
          <div className="mt-3 text-sm text-[#fef2f2]/40">
            Staking{" "}
            <span className="text-[#d4a24e] font-semibold">
              {userTotalStaked ? Number(formatEther(userTotalStaked)).toLocaleString() : "0"}
            </span>{" "}
            RED
          </div>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-2xl mb-8">
        <div className="card-lobster rounded-xl p-5 text-center">
          <div className="text-xs uppercase tracking-widest text-[#fef2f2]/40 mb-1">Total RED Staked</div>
          <div className="text-2xl font-bold text-gradient-red">{totalStakedFormatted}</div>
        </div>
        <div className="card-lobster rounded-xl p-5 text-center">
          <div className="text-xs uppercase tracking-widest text-[#fef2f2]/40 mb-1">Total BOTSTER</div>
          <div className="text-2xl font-bold text-gradient-gold">
            {stats.totalBotster.toLocaleString("en-US", { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="card-lobster rounded-xl p-5 text-center">
          <div className="text-xs uppercase tracking-widest text-[#fef2f2]/40 mb-1">Stakers</div>
          <div className="text-2xl font-bold text-[#fef2f2]">{stats.stakerCount}</div>
        </div>
      </div>

      {/* Stake + Your Stakes */}
      <div className="flex flex-col md:flex-row gap-6 w-full max-w-4xl mb-8">
        {/* Stake Card */}
        <div className="card-lobster rounded-2xl glow-red-sm flex-1 p-6">
          <h2 className="text-xl font-bold text-[#fef2f2] mb-1">Stake RED</h2>
          <p className="text-sm text-[#fef2f2]/40 mb-4">Minimum 1,000 RED per stake</p>

          {/* Balance display */}
          {address && redBalance !== undefined && (
            <div className="text-xs text-[#fef2f2]/40 mb-3">
              Balance: <span className="text-[#d4a24e]">{Number(formatEther(redBalance)).toLocaleString()} RED</span>
            </div>
          )}

          <div className="mb-4">
            <label className="text-xs uppercase tracking-widest text-[#fef2f2]/40 mb-2 block">Amount (RED)</label>
            <input
              type="number"
              placeholder="10000"
              className="input input-bordered w-full bg-[#0d0505] border-[#c41230]/30 text-[#fef2f2] placeholder:text-[#fef2f2]/20 focus:border-[#c41230] focus:outline-none"
              value={stakeAmount}
              onChange={e => setStakeAmount(e.target.value)}
              min="1000"
            />
          </div>
          <button
            className="btn w-full bg-[#c41230] hover:bg-[#a00f28] border-none text-white font-bold text-base"
            onClick={handleStake}
            disabled={!address || isActionPending || !stakeAmount || Number(stakeAmount) < 1000}
          >
            {!address
              ? "Connect Wallet"
              : approveLoading
                ? "Approving RED..."
                : stakeLoading
                  ? "Staking..."
                  : needsApproval
                    ? "Approve & Stake"
                    : "Stake RED"}
          </button>
        </div>

        {/* Active Stakes */}
        <div className="card-lobster rounded-2xl glow-red-sm flex-1 p-6">
          <h2 className="text-xl font-bold text-[#fef2f2] mb-4">Your Stakes</h2>
          {activeStakes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-[#fef2f2]/30">
              <div className="text-4xl mb-2">&#129438;</div>
              <p className="text-sm">No active stakes yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeStakes.map(s => (
                <div
                  key={s.index}
                  className="flex items-center justify-between bg-[#0d0505]/60 rounded-lg px-4 py-3 border border-[#c41230]/10"
                >
                  <div>
                    <div className="font-semibold text-[#fef2f2]">
                      {Number(formatEther(s.amount)).toLocaleString()} RED
                    </div>
                    <div className="text-xs text-[#fef2f2]/30">
                      Since {new Date(Number(s.stakedAt) * 1000).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    className="btn btn-sm bg-transparent border border-[#c41230]/40 text-[#c41230] hover:bg-[#c41230] hover:text-white"
                    onClick={() => handleUnstake(s.index)}
                    disabled={unstakeLoading}
                  >
                    Unstake
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Leaderboard Preview */}
      <div className="card-lobster rounded-2xl glow-red-sm w-full max-w-2xl mb-8 p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-[#fef2f2]">Leaderboard</h2>
          <Link href="/leaderboard" className="text-sm text-[#d4a24e] hover:text-[#f5d78e] transition-colors">
            View All &rarr;
          </Link>
        </div>
        {leaderboard.length === 0 ? (
          <p className="text-sm text-[#fef2f2]/30 text-center py-4">No stakers yet. Be the first!</p>
        ) : (
          <div className="space-y-2">
            {leaderboard.slice(0, 10).map(entry => {
              const isYou = entry.wallet.toLowerCase() === address?.toLowerCase();
              return (
                <div
                  key={entry.wallet}
                  className={`flex items-center justify-between px-4 py-2.5 rounded-lg ${
                    isYou ? "bg-[#c41230]/15 border border-[#c41230]/30" : "bg-[#0d0505]/40"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                        entry.rank === 1
                          ? "bg-[#d4a24e] text-[#1a0a0a]"
                          : entry.rank === 2
                            ? "bg-[#c0c0c0] text-[#1a0a0a]"
                            : entry.rank === 3
                              ? "bg-[#cd7f32] text-[#1a0a0a]"
                              : "bg-[#2a1010] text-[#fef2f2]/50"
                      }`}
                    >
                      {entry.rank}
                    </span>
                    <span className="text-sm text-[#fef2f2]/70 flex items-center gap-2">
                      <Address address={entry.wallet as `0x${string}`} chain={base} onlyEnsOrAddress />
                      {isYou && <span className="text-[#c41230] font-bold text-xs">(You)</span>}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-[#d4a24e]">
                    {entry.botster.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
