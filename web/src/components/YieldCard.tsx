"use client";

interface YieldCardProps {
  usdcPlusBalance: number;
  apy: number;
  dailyYield: number;
}

export function YieldCard({ usdcPlusBalance, apy, dailyYield }: YieldCardProps) {
  return (
    <div className="card-bauhaus p-5 sm:p-6 relative overflow-hidden">
      <div className="absolute -top-4 -right-4 w-16 h-16 rounded-full bg-bauhaus-yellow/20" />
      <div className="absolute -bottom-2 -left-2 w-8 h-8 rotate-45 bg-bauhaus-yellow" />

      <div className="relative z-10">
        <p className="text-xs font-bold uppercase tracking-widest text-bauhaus-black/50 mb-2">
          USDC+ Yield
        </p>

        <div className="flex items-end gap-2">
          <span className="text-3xl sm:text-4xl font-black text-bauhaus-blue leading-none">
            {apy.toFixed(2)}
          </span>
          <span className="text-sm font-bold text-bauhaus-black/60 mb-1">%</span>
          <span className="text-xs font-bold uppercase tracking-wider text-bauhaus-black/40 mb-1">
            APY
          </span>
        </div>

        <div className="mt-4 pt-4 border-t-2 border-bauhaus-black/20">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold uppercase tracking-widest text-bauhaus-black/40">
              USDC+
            </span>
            <span className="text-lg font-black text-bauhaus-blue">
              ${usdcPlusBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex justify-between items-center mt-1">
            <span className="text-xs font-bold uppercase tracking-widest text-bauhaus-black/40">
              Daily
            </span>
            <span className="text-sm font-bold text-bauhaus-black/70">
              +${dailyYield.toFixed(4)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
