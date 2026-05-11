"use client";

import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useState, useEffect } from "react";
import { api, getStoredApiKey, storeApiKey } from "@/lib/api";

export function WalletConnect() {
  const { publicKey, signMessage, connected } = useWallet();
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setApiKey(getStoredApiKey());
  }, []);

  useEffect(() => {
    if (connected && publicKey) {
      authenticate();
    }
  }, [connected, publicKey]);

  async function authenticate() {
    if (!publicKey) return;
    setLoading(true);
    setError(null);

    try {
      const walletAddress = publicKey.toBase58();
      const { apiKey: key } = await api.auth.register(walletAddress);
      storeApiKey(key);
      setApiKey(key);
    } catch (err: any) {
      if (err.message === 'User already exists') {
        try {
          const { apiKey: key } = await api.auth.login(walletAddress);
          storeApiKey(key);
          setApiKey(key);
        } catch (loginErr) {
          setError('Login failed');
        }
      } else {
        setError('Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  }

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