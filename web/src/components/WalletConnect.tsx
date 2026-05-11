"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useState, useEffect } from "react";
import { getStoredApiKey } from "@/lib/api";

export function WalletConnect() {
  const { publicKey, connected } = useWallet();
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setApiKey(getStoredApiKey());
  }, []);

  useEffect(() => {
    if (connected && publicKey) {
      setLoading(true);
      setError(null);
      setTimeout(() => setLoading(false), 500);
    }
  }, [connected, publicKey]);

  return (
    <div className="flex items-center gap-4">
      {loading && <span className="text-sm text-gray-400">Authenticating...</span>}
      {error && <span className="text-sm text-red-400">{error}</span>}
      {apiKey && !loading && (
        <span className="text-xs text-green-400 bg-green-400/10 px-2 py-1 rounded">
          API Connected
        </span>
      )}
      <WalletMultiButton className="!bg-bauhaus-crimson hover:!bg-bauhaus-crimson/90 !text-white !border-0" />
    </div>
  );
}