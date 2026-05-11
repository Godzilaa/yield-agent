"use client";

interface StrategyCardProps {
  strategy: string;
  fundingRate: number;
  longPct: number;
  solPrice: number;
}

const STRATEGIES = {
  shark: {
    name: "Shark",
    desc: "Aggressive momentum trader",
    color: "bg-bauhaus-red",
    emoji: "▲",
  },
  wolf: {
    name: "Wolf",
    desc: "Patient mean reversion",
    color: "bg-bauhaus-blue",
    emoji: "◉",
  },
  grid: {
    name: "Grid",
    desc: "Systematic market-maker",
    color: "bg-bauhaus-yellow",
    emoji: "◆",
  },
};

export function StrategyCard({
  strategy,
  fundingRate,
  longPct,
  solPrice,
}: StrategyCardProps) {
  const strat = STRATEGIES[strategy as keyof typeof STRATEGIES] || STRATEGIES.shark;
  const sentiment =
    longPct > 60 ? "BEARISH" : longPct < 40 ? "BULLISH" : "NEUTRAL";

  return (
    <div className="card-bauhaus p-5 sm:p-6 relative">
      <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-bauhaus-black" />

      <p className="text-xs font-bold uppercase tracking-widest text-bauhaus-black/50 mb-3">
        Active Strategy
      </p>

      <div className="flex items-center gap-3 mb-4">
        <div
          className={`w-12 h-12 ${strat.color} border-2 border-bauhaus-black rounded-full flex items-center justify-center`}
        >
          <span className="text-2xl text-bauhaus-white font-black">
            {strat.emoji}
          </span>
        </div>
        <div>
          <p className="text-xl font-black uppercase">{strat.name}</p>
          <p className="text-xs font-medium text-bauhaus-black/60">{strat.desc}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="bg-bauhaus-canvas border-2 border-bauhaus-black p-3">
          <p className="text-[10px] font-black uppercase tracking-widest text-bauhaus-black/40">
            Funding
          </p>
          <p className="text-sm font-black text-bauhaus-black/80 mt-0.5">
            {fundingRate >= 0 ? "+" : ""}
            {(fundingRate * 100).toFixed(4)}%
          </p>
        </div>
        <div className="bg-bauhaus-canvas border-2 border-bauhaus-black p-3">
          <p className="text-[10px] font-black uppercase tracking-widest text-bauhaus-black/40">
            Long %
          </p>
          <p className="text-sm font-black text-bauhaus-black/80 mt-0.5">
            {longPct.toFixed(1)}%
          </p>
        </div>
      </div>

      <div className="mt-3">
        <p className="text-[10px] font-black uppercase tracking-widest text-bauhaus-black/40">
          Sentiment
        </p>
        <p
          className={`text-lg font-black mt-0.5 ${
            sentiment === "BEARISH"
              ? "text-bauhaus-red"
              : sentiment === "BULLISH"
              ? "text-bauhaus-blue"
              : "text-bauhaus-black/60"
          }`}
        >
          {sentiment}
        </p>
      </div>
    </div>
  );
}
