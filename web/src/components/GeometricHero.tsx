"use client";

interface GeometricHeroProps {
  strategy: string;
  solPrice: number;
  connected?: boolean;
}

export function GeometricHero({ strategy, solPrice, connected }: GeometricHeroProps) {
  return (
    <header className="relative bg-bauhaus-blue border-b-4 border-bauhaus-black overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
        <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-4 h-4 rounded-full bg-bauhaus-yellow" />
              <div className="w-4 h-4 bg-bauhaus-red" />
              <div className="w-4 h-4 rotate-45 bg-bauhaus-white" />
            </div>
            <h1 className="text-4xl sm:text-6xl lg:text-8xl font-black uppercase tracking-tighter leading-[0.9] text-bauhaus-white">
              AutoYield
              <br />
              <span className="text-bauhaus-yellow">Agent</span>
            </h1>
            <p className="mt-4 text-base sm:text-lg font-medium text-bauhaus-white/80 uppercase tracking-wider">
              Solana DeFi Autopilot
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-bauhaus-white text-bauhaus-black font-bold text-xs uppercase tracking-wider rounded-full border-2 border-bauhaus-black">
                <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-bauhaus-red animate-pulse'}`} />
                {connected ? 'LIVE' : 'OFFLINE'}
              </span>
              <span className="px-3 py-1 bg-bauhaus-yellow text-bauhaus-black font-bold text-xs uppercase tracking-wider rounded-full border-2 border-bauhaus-black">
                {strategy.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="relative w-32 h-32 sm:w-48 sm:h-48 lg:w-64 lg:h-64">
            <div className="absolute inset-0 rounded-full border-4 sm:border-8 border-bauhaus-yellow bg-bauhaus-white/10" />
            <div className="absolute -top-2 -right-2 sm:-top-4 sm:-right-4 w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-bauhaus-red" />
            <div className="absolute -bottom-2 -left-2 sm:-bottom-4 sm:-left-4 w-6 h-6 sm:w-10 sm:h-10 rotate-45 bg-bauhaus-white" />
            <div className="absolute inset-4 sm:inset-8 flex flex-col items-center justify-center">
              <span className="text-2xl sm:text-4xl lg:text-5xl font-black text-bauhaus-white">
                ${solPrice}
              </span>
              <span className="text-xs sm:text-sm font-bold text-bauhaus-yellow uppercase tracking-wider">
                SOL/USD
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="dot-grid absolute inset-0 opacity-10" />
    </header>
  );
}
