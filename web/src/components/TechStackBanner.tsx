"use client";

export function TechStackBanner() {
  const stack = [
    { name: "OpenClaw", desc: "Agent runtime" },
    { name: "Reflect", desc: "USDC+ yield" },
    { name: "Drift", desc: "Perp trading" },
    { name: "ClawRouter", desc: "LLM (USDC)" },
    { name: "Solana", desc: "Blockchain" },
  ];

  return (
    <div className="bg-bauhaus-black border-t-4 border-bauhaus-black py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-bauhaus-red" />
            <div className="w-3 h-3 bg-bauhaus-blue" />
            <div className="w-3 h-3 rotate-45 bg-bauhaus-yellow" />
            <span className="ml-2 text-xs font-black uppercase tracking-widest text-bauhaus-white/60">
              Tech Stack
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6">
            {stack.map((item) => (
              <div key={item.name} className="text-center">
                <p className="text-sm sm:text-base font-black text-bauhaus-white uppercase">
                  {item.name}
                </p>
                <p className="text-[10px] font-medium text-bauhaus-white/40 uppercase tracking-wider">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
