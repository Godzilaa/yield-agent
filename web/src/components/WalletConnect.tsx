"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useState, useEffect, useRef } from "react";
import { getStoredApiKey } from "@/lib/api";

export function WalletConnect() {
  const { publicKey, connected, disconnect } = useWallet();
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setApiKey(getStoredApiKey());
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const shortAddress = publicKey ? `${publicKey.toBase58().slice(0, 4)}...${publicKey.toBase58().slice(-4)}` : '';

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="flex items-center gap-3">
        {connected && publicKey ? (
          <div className="relative">
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="flex items-center gap-2 px-4 py-2 bg-bauhaus-crimson hover:bg-bauhaus-crimson/90 text-white font-bold text-sm rounded-lg border-2 border-bauhaus-black shadow-[2px_2px_0_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0_#000]"
            >
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span>{shortAddress}</span>
              <svg className={`w-4 h-4 transition-transform ${showDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showDropdown && (
              <div className="absolute right-0 mt-2 w-56 bg-white border-2 border-bauhaus-black rounded-lg shadow-[4px_4px_0_#000] overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-gray-200">
                  <p className="text-xs text-gray-500 uppercase font-bold">Connected Wallet</p>
                  <p className="text-sm font-mono font-semibold text-bauhaus-black mt-1">{shortAddress}</p>
                </div>
                {apiKey && (
                  <div className="px-4 py-3 bg-green-50 border-b border-green-200">
                    <p className="text-xs text-green-600 uppercase font-bold">API Status</p>
                    <p className="text-sm font-semibold text-green-700 mt-1 flex items-center gap-2">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Connected
                    </p>
                  </div>
                )}
                <button
                  onClick={() => { disconnect(); setShowDropdown(false); }}
                  className="w-full px-4 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  Disconnect
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="wallet-adapter-button-trigger">
            <button
              className="px-5 py-2.5 bg-bauhaus-yellow hover:bg-bauhaus-yellow/90 text-bauhaus-black font-bold text-sm rounded-lg border-2 border-bauhaus-black shadow-[2px_2px_0_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0_#000]"
            >
              Connect Wallet
            </button>
          </div>
        )}
      </div>
    </div>
  );
}