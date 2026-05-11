"use client";

import { useState, useEffect } from "react";
import { AgentStatus } from "@/components/AgentStatus";
import { PortfolioCard } from "@/components/PortfolioCard";
import { YieldCard } from "@/components/YieldCard";
import { PositionsCard } from "@/components/PositionsCard";
import { StrategyCard } from "@/components/StrategyCard";
import { ControlPanel } from "@/components/ControlPanel";
import { GeometricHero } from "@/components/GeometricHero";
import { TechStackBanner } from "@/components/TechStackBanner";
import { WalletConnect } from "@/components/WalletConnect";
import { getStoredApiKey } from "@/lib/api";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface DashboardData {
  sol: number;
  usdc: number;
  usdcPlus: number;
  totalValue: number;
  dailyYield: number;
  annualizedYield: number;
  positions: Array<{
    market: string;
    direction: 'long' | 'short';
    size: number;
    entryPrice: number;
    currentPrice: number;
    unrealizedPnL: number;
    leverage: number;
  }>;
  strategy: string;
  trading: boolean;
  lastUpdate: string;
  agentWallet: string;
  solPrice: number;
  fundingRate: number;
  openInterest: number;
  longPct: number;
  connected: boolean;
}

const DEFAULT_DATA: DashboardData = {
  sol: 0,
  usdc: 0,
  usdcPlus: 0,
  totalValue: 0,
  dailyYield: 0,
  annualizedYield: 0,
  positions: [],
  strategy: 'wolf',
  trading: false,
  lastUpdate: '',
  agentWallet: '',
  solPrice: 0,
  fundingRate: 0,
  openInterest: 0,
  longPct: 50,
  connected: false,
};

export default function Home() {
  const [data, setData] = useState<DashboardData>(DEFAULT_DATA);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  async function fetchData() {
    try {
      const apiKey = getStoredApiKey();
      
      const [portfolioRes, marketRes] = await Promise.all([
        apiKey ? fetch(`${API_BASE}/api/portfolio`, {
          headers: { 'Authorization': `Bearer ${apiKey}` }
        }).then(r => r.json()).catch(() => null) : null,
        fetch(`${API_BASE}/api/live/market`).then(r => r.json()).catch(() => null)
      ]);

      const portfolio = portfolioRes || { totalValue: 0, usdcBalance: 0, usdcPlusBalance: 0, openPositions: [] };

      setData({
        sol: 0,
        usdc: portfolio.usdcBalance || 0,
        usdcPlus: portfolio.usdcPlusBalance || 0,
        totalValue: portfolio.totalValue || 0,
        dailyYield: 0,
        annualizedYield: 0,
        positions: portfolio.openPositions || [],
        strategy: 'wolf',
        trading: marketRes?.connected || false,
        lastUpdate: new Date().toLocaleTimeString(),
        agentWallet: apiKey ? '7yneNV...LKA' : '',
        solPrice: 0,
        fundingRate: 0,
        openInterest: 0,
        longPct: 50,
        connected: marketRes?.connected || false,
      });
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  }

  const apy = data.totalValue > 0 ? (data.dailyYield / data.totalValue) * 365 * 100 : 0;

  return (
    <div className="min-h-screen bg-bauhaus-canvas">
      <header className="sticky top-0 z-50 bg-bauhaus-blue/95 backdrop-blur-sm border-b-4 border-bauhaus-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-bauhaus-yellow border-2 border-bauhaus-black" />
              <span className="font-black text-lg text-bauhaus-white uppercase tracking-tight">AutoYield</span>
            </div>
            <WalletConnect />
          </div>
        </div>
      </header>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-bauhaus-black font-bold">Loading...</div>
        </div>
      ) : (
        <>
          <GeometricHero
            strategy={data.strategy} 
            solPrice={data.solPrice} 
            connected={data.connected}
          />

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
              connected={data.connected}
            />

            <ControlPanel />

            <TechStackBanner />
          </main>
        </>
      )}
    </div>
  );
}