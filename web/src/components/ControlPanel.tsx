"use client";

import { useState } from "react";
import { Pause, Play, RotateCcw, Zap, RefreshCw, Wallet } from "lucide-react";

export function ControlPanel() {
  const [strategy, setStrategy] = useState<"shark" | "wolf" | "grid">("shark");
  const [trading, setTrading] = useState(true);
  const [loading, setLoading] = useState(false);

  const strategies = [
    {
      key: "shark",
      label: "Shark",
      desc: "Momentum",
      color: "bg-bauhaus-red",
    },
    {
      key: "wolf",
      label: "Wolf",
      desc: "Mean Reversion",
      color: "bg-bauhaus-blue",
    },
    {
      key: "grid",
      label: "Grid",
      desc: "Market Maker",
      color: "bg-bauhaus-yellow",
    },
  ] as const;

  const handleAction = async (action: string) => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    setLoading(false);
  };

  return (
    <div className="card-bauhaus p-5 sm:p-6">
      <h2 className="text-xs font-black uppercase tracking-widest text-bauhaus-black/50 mb-4">
        Control Panel
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-bauhaus-black/40 mb-3">
            Strategy
          </p>
          <div className="grid grid-cols-3 gap-2">
            {strategies.map((s) => (
              <button
                key={s.key}
                onClick={() => setStrategy(s.key)}
                className={`p-3 border-2 border-bauhaus-black text-center transition-all ${
                  strategy === s.key
                    ? `${s.color} text-bauhaus-white shadow-bauhaus-md`
                    : "bg-bauhaus-white text-bauhaus-black hover:-translate-y-0.5"
                }`}
              >
                <p className="font-black text-sm">{s.label}</p>
                <p className="text-[10px] font-medium opacity-70">{s.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-bauhaus-black/40 mb-3">
            Actions
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              onClick={() => handleAction("deposit")}
              className="btn-yellow px-3 py-2 text-xs sm:text-sm"
            >
              <Wallet className="w-4 h-4 inline mr-1" />
              Deposit
            </button>
            <button
              onClick={() => handleAction("compound")}
              className="btn-secondary px-3 py-2 text-xs sm:text-sm"
            >
              <RefreshCw className="w-4 h-4 inline mr-1" />
              Compound
            </button>
            <button
              onClick={() => handleAction("long")}
              className="btn-outline px-3 py-2 text-xs sm:text-sm"
            >
              <Zap className="w-4 h-4 inline mr-1" />
              Long
            </button>
            <button
              onClick={() => setTrading(!trading)}
              className={`px-3 py-2 text-xs sm:text-sm border-2 border-bauhaus-black font-bold uppercase tracking-wider transition-all ${
                trading
                  ? "bg-bauhaus-red text-bauhaus-white shadow-bauhaus-md"
                  : "bg-bauhaus-white text-bauhaus-black shadow-bauhaus-md"
              }`}
            >
              {trading ? (
                <>
                  <Pause className="w-4 h-4 inline mr-1" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 inline mr-1" />
                  Start
                </>
              )}
            </button>
          </div>

          <button
            onClick={() => handleAction("reset")}
            className="mt-3 w-full btn-bauhaus bg-bauhaus-white text-bauhaus-black shadow-bauhaus-sm text-xs sm:text-sm"
          >
            <RotateCcw className="w-4 h-4 inline mr-1" />
            Reset Risk Params
          </button>
        </div>
      </div>
    </div>
  );
}
