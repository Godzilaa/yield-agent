import type { Metadata } from "next";
import "./globals.css";
import "@solana/wallet-adapter-react-ui/styles.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "AutoYield Agent — Solana DeFi Autopilot",
  description: "Deposit USDC into Reflect USDC+ for auto-yield, trade perpetual futures on Drift.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-outfit antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}