import React from "react";
import { SwitchTheme } from "~~/components/SwitchTheme";

export const Footer = () => {
  return (
    <div className="min-h-0 py-5 px-1 mb-11 lg:mb-0">
      <div>
        <div className="fixed flex justify-between items-center w-full z-10 p-4 bottom-0 left-0 pointer-events-none">
          <div className="flex flex-col md:flex-row gap-2 pointer-events-auto" />
          <SwitchTheme className="pointer-events-auto" />
        </div>
      </div>
      <div className="w-full">
        <div className="wave-divider w-full mb-4" />
        <div className="flex justify-center items-center gap-3 text-sm text-[#fef2f2]/30">
          <span>&#129438;</span>
          <a
            href="https://basescan.org/address/0xaff101e17c735F3b8F5209FC9ff3AfaEc86fb6Cf"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#c41230] transition-colors"
          >
            Contract
          </a>
          <span className="text-[#c41230]/30">|</span>
          <a
            href="https://basescan.org/address/0x2e662015A501F066e043D64d04F77ffE551A4b07"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#c41230] transition-colors"
          >
            RED Token
          </a>
          <span className="text-[#c41230]/30">|</span>
          <span className="text-[#fef2f2]/20">RedBotster on Base</span>
        </div>
      </div>
    </div>
  );
};
