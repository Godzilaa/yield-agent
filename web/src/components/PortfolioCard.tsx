"use client";

interface PortfolioCardProps {
  totalValue: number;
  solBalance: number;
  usdcBalance: number;
  lastUpdate: string;
}

export function PortfolioCard({
  totalValue,
  solBalance,
  usdcBalance,
  lastUpdate,
}: PortfolioCardProps) {
  return (
    <div className="card-bauhaus p-5 sm:p-6 relative">
      <div className="absolute top-2 right-2 w-3 h-3 rounded-full bg-bauhaus-red" />
      <div className="absolute bottom-2 left-2 w-3 h-3 rotate-45 bg-bauhaus-blue" />

      <p className="text-xs font-bold uppercase tracking-widest text-bauhaus-black/50 mb-2">
        Portfolio Value
      </p>
      <p className="text-3xl sm:text-4xl font-black text-bauhaus-black leading-none">
        ${totalValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}
      </p>

      <div className="mt-4 pt-4 border-t-2 border-bauhaus-black/20 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-bauhaus-black/40">
            SOL
          </p>
          <p className="text-lg font-bold font-outfit">{solBalance.toFixed(4)}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-bauhaus-black/40">
            USDC
          </p>
          <p className="text-lg font-bold font-outfit">
            ${usdcBalance.toLocaleString()}
          </p>
        </div>
      </div>

      <p className="mt-3 text-[10px] text-bauhaus-black/40 font-medium">
        Updated {lastUpdate}
      </p>
    </div>
  );
}
