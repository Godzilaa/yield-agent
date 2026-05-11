"use client";

import { TrendingUp, TrendingDown } from "lucide-react";

interface Position {
  market: string;
  direction: "long" | "short";
  size: number;
  entryPrice: number;
  currentPrice: number;
  unrealizedPnL: number;
  leverage: number;
}

interface PositionsCardProps {
  positions: Position[];
}

export function PositionsCard({ positions }: PositionsCardProps) {
  const totalPnL = positions.reduce((sum, p) => sum + p.unrealizedPnL, 0);

  return (
    <div className="card-bauhaus p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xs font-black uppercase tracking-widest text-bauhaus-black/50">
          Open Positions
        </h2>
        <span className="px-3 py-1 bg-bauhaus-red text-bauhaus-white text-xs font-bold uppercase rounded-full border-2 border-bauhaus-black">
          {positions.length}
        </span>
      </div>

      {positions.length === 0 ? (
        <div className="py-8 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full border-4 border-bauhaus-black/20 flex items-center justify-center">
            <span className="text-2xl font-black text-bauhaus-black/30">○</span>
          </div>
          <p className="text-sm font-bold text-bauhaus-black/50 uppercase tracking-wider">
            No open positions
          </p>
          <p className="text-xs text-bauhaus-black/40 mt-1">
            Strategy will open positions automatically
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {positions.map((pos, i) => (
            <div
              key={i}
              className="bg-bauhaus-canvas border-2 border-bauhaus-black p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-full border-2 border-bauhaus-black flex items-center justify-center ${
                    pos.direction === "long" ? "bg-bauhaus-blue" : "bg-bauhaus-red"
                  }`}
                >
                  {pos.direction === "long" ? (
                    <TrendingUp className="w-5 h-5 text-bauhaus-white" strokeWidth={3} />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-bauhaus-white" strokeWidth={3} />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm uppercase">{pos.market}</span>
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-bauhaus-black ${
                        pos.direction === "long"
                          ? "bg-bauhaus-blue text-bauhaus-white"
                          : "bg-bauhaus-red text-bauhaus-white"
                      }`}
                    >
                      {pos.direction} {pos.leverage}x
                    </span>
                  </div>
                  <p className="text-xs font-medium text-bauhaus-black/60 mt-0.5">
                    {pos.size} SOL @ ${pos.entryPrice.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p
                  className={`text-lg font-black ${
                    pos.unrealizedPnL >= 0 ? "text-bauhaus-blue" : "text-bauhaus-red"
                  }`}
                >
                  {pos.unrealizedPnL >= 0 ? "+" : ""}$
                  {pos.unrealizedPnL.toFixed(2)}
                </p>
                <p className="text-[10px] font-medium text-bauhaus-black/50">
                  ${pos.currentPrice.toFixed(2)}
                </p>
              </div>
            </div>
          ))}

          {positions.length > 0 && (
            <div className="pt-3 border-t-2 border-bauhaus-black flex justify-between items-center">
              <span className="text-xs font-black uppercase tracking-widest text-bauhaus-black/50">
                Total PnL
              </span>
              <span
                className={`text-xl font-black ${
                  totalPnL >= 0 ? "text-bauhaus-blue" : "text-bauhaus-red"
                }`}
              >
                {totalPnL >= 0 ? "+" : ""}${totalPnL.toFixed(2)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
