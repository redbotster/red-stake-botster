"use client";

import { useEffect, useState } from "react";

type Props = {
  botster: number;
  accrualRateWei: string;
};

const DIVISOR = 1.728e24;

export const ConvictionCounter = ({ botster, accrualRateWei }: Props) => {
  const [display, setDisplay] = useState(botster);

  useEffect(() => {
    setDisplay(botster);
  }, [botster]);

  useEffect(() => {
    const ratePerSecond = Number(accrualRateWei) / DIVISOR;
    if (ratePerSecond <= 0) return;

    const interval = setInterval(() => {
      setDisplay(prev => prev + ratePerSecond / 10);
    }, 100);

    return () => clearInterval(interval);
  }, [accrualRateWei]);

  const formatted =
    display >= 1000 ? display.toLocaleString("en-US", { maximumFractionDigits: 2 }) : display.toFixed(6);

  return (
    <div className="relative">
      <div className="text-5xl md:text-7xl font-mono font-black tabular-nums text-gradient-gold glow-gold tracking-tight">
        {formatted}
      </div>
      <div className="text-xs uppercase tracking-[0.3em] text-[#d4a24e]/60 mt-2 text-center">BOTSTER Earned</div>
    </div>
  );
};
