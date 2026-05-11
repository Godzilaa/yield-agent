"use client";

import { useState } from "react";
import { AgentStatus } from "@/components/AgentStatus";
import { PortfolioCard } from "@/components/PortfolioCard";
import { YieldCard } from "@/components/YieldCard";
import { PositionsCard } from "@/components/PositionsCard";
import { StrategyCard } from "@/components/StrategyCard";
import { ControlPanel } from "@/components/ControlPanel";
import { GeometricHero } from "@/components/GeometricHero";
import { TechStackBanner } from "@/components/TechStackBanner";
import { WalletConnect } from "@/components/WalletConnect";
import { getStoredApiKey, api } from "@/lib/api";

const MOCK_DATA = {
  sol: 2.4821,
  usdc: 1240.5,
  usdcPlus: 8920.3,
  totalValue: 10160.8,
  dailyYield: 1.23,
  annualizedYield: 5.05,
  positions: [
    {
      market: "SOL",
      direction: "long" as const,
      size: 1.5,
      entryPrice: 178.42,
      currentPrice: 182.15,
      unrealizedPnL: 5.6,
      leverage: 3,
    },
  ],
  strategy: "shark",
  trading: true,
  lastUpdate: new Date().toLocaleTimeString(),
  agentWallet: "7xK3...2mN9",
  solPrice: 182.15,
  fundingRate: -0.0023,
  openInterest: 124500000,
  longPct: 52.3,
};

export default function Home() {
  const [data, setData] = useState(MOCK_DATA);
  const apiKey = typeof window !== 'undefined' ? getStoredApiKey() : null;
  const apy = (data.dailyYield / data.totalValue) * 365 * 100;

  async function fetchPortfolio() {
    if (!apiKey) return;
    try {
      const portfolio = await api.portfolio.get(apiKey);
      console.log('Portfolio:', portfolio);
    } catch (err) {
      console.error('Failed to fetch portfolio:', err);
    }
  }

  return (
    <div className="min-h-screen bg-bauhaus-canvas">
      <div className="flex justify-end p-4">
        <WalletConnect />
      </div>

      <GeometricHero strategy={data.strategy} solPrice={data.solPrice} />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6">
          <PortfolioCard
            totalValue={data.totalValue}
            solBalance={data.sol}
            usdcBalance={data.usdc}
            lastUpdate={data.lastUpdate}
          />
          <YieldCard
            usdcPlusBalance={data.usdcPlus}
            apy={apy}
            dailyYield={data.dailyYield}
          />
          <StrategyCard
            strategy={data.strategy}
            fundingRate={data.fundingRate}
            longPct={data.longPct}
            solPrice={data.solPrice}
          />
        </div>

        <PositionsCard positions={data.positions} />

        <AgentStatus
          trading={data.trading}
          wallet={data.agentWallet}
          strategy={data.strategy}
        />

        <ControlPanel />

        <TechStackBanner />
      </main>
    </div>
  );
}