"use client";

import { useEffect, useState } from "react";
import { Address } from "@scaffold-ui/components";
import type { NextPage } from "next";
import { base } from "viem/chains";
import { useAccount } from "wagmi";

type LeaderEntry = { rank: number; wallet: string; botster: number };

const LeaderboardPage: NextPage = () => {
  const { address } = useAccount();
  const [leaderboard, setLeaderboard] = useState<LeaderEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/cv/leaderboard")
      .then(r => r.json())
      .then(data => {
        setLeaderboard(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col items-center grow pt-8 px-4 pb-12">
      <div className="text-4xl mb-2">&#129438;</div>
      <h1 className="text-3xl font-black mb-2 text-gradient-gold">BOTSTER Leaderboard</h1>
      <p className="text-sm text-[#fef2f2]/40 mb-6">Top conviction stakers</p>
      <div className="wave-divider w-32 mb-8" />

      <div className="card-lobster rounded-2xl glow-red-sm w-full max-w-2xl p-6">
        {loading ? (
          <div className="flex justify-center py-12">
            <span className="loading loading-spinner loading-lg text-[#c41230]"></span>
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-3">&#129438;</div>
            <p className="text-[#fef2f2]/40">No stakers yet. Be the first!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {leaderboard.map(entry => {
              const isYou = entry.wallet.toLowerCase() === address?.toLowerCase();
              return (
                <div
                  key={entry.wallet}
                  className={`flex items-center justify-between px-4 py-3 rounded-lg transition-all ${
                    isYou ? "bg-[#c41230]/15 border border-[#c41230]/30" : "bg-[#0d0505]/40 hover:bg-[#0d0505]/60"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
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
                    <div className="flex items-center gap-2">
                      <Address address={entry.wallet as `0x${string}`} chain={base} onlyEnsOrAddress />
                      {isYou && <span className="text-xs font-bold text-[#c41230]">(You)</span>}
                    </div>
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

export default LeaderboardPage;
