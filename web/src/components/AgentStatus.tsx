"use client";

interface AgentStatusProps {
  trading: boolean;
  wallet: string;
  strategy: string;
  connected?: boolean;
}

export function AgentStatus({ trading, wallet, strategy, connected }: AgentStatusProps) {
  return (
    <div className="relative">
      <div className="absolute inset-0 dot-grid opacity-5" />

      <div className="relative bg-bauhaus-yellow border-4 border-bauhaus-black p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`w-6 h-6 rounded-full border-2 border-bauhaus-black ${
                connected ? "bg-green-500 animate-pulse" : trading ? "bg-bauhaus-blue" : "bg-bauhaus-red"
              }`}
            />
            <div>
              <p className="font-black text-lg text-bauhaus-black uppercase tracking-tight">
                Agent {connected ? "Online" : trading ? "Trading" : "Offline"}
              </p>
              <p className="text-xs font-bold text-bauhaus-black/60">
                Wallet: {wallet} · {strategy.toUpperCase()} · {connected ? "Connected" : "Disconnected"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-black text-bauhaus-black/60 uppercase tracking-wider">
              OODA Loop · 30s
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {["OBSERVE", "ORIENT", "DECIDE", "ACT"].map((step, i) => (
            <div key={step} className="text-center">
              <div className="w-full h-2 bg-bauhaus-black/20 border border-bauhaus-black relative">
                <div
                  className="h-full bg-bauhaus-blue"
                  style={{ width: connected ? "50%" : "10%" }}
                />
              </div>
              <p className="text-[10px] font-black uppercase text-bauhaus-black/60 mt-1">
                {step}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
