import { Connection, PublicKey } from "@solana/web3.js";

const USDC_MINT = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8DH4F9pED1LW1Nfx");

export interface BalanceResult {
  usdc: number;
  usdcPlus: number;
  totalValue: number;
  dailyYield: number;
  annualizedYield: number;
  apy: number;
}

export async function getUSDCBalance(connection: Connection, wallet: PublicKey): Promise<number> {
  const ata = await getATA(USDC_MINT.toString(), wallet.toString());
  const accountInfo = await connection.getAccountInfo(ata);
  if (!accountInfo) return 0;
  const amount = accountInfo.data.readBigUInt64LE(44);
  return Number(amount) / 1_000_000;
}

export async function getUsdcPlusBalance(connection: Connection, wallet: PublicKey): Promise<number> {
  const usdcPlusMint = new PublicKey("7r5nBauByDQBEG5F7QxF3c1V5eE6yGjCJ3uVpnwWkF4D");
  const ata = await getATA(usdcPlusMint.toString(), wallet.toString());
  const accountInfo = await connection.getAccountInfo(ata);
  if (!accountInfo) return 0;
  const amount = accountInfo.data.readBigUInt64LE(44);
  const price = await getUsdcPlusPrice();
  return (Number(amount) / 1_000_000) * price;
}

export async function getUsdcPlusPrice(): Promise<number> {
  return 1.0 + (0.05 / 365);
}

export async function getReflectBalances(connection: Connection, wallet: PublicKey): Promise<BalanceResult> {
  const usdc = await getUSDCBalance(connection, wallet);
  const usdcPlus = await getUsdcPlusBalance(connection, wallet);
  const totalValue = usdc + usdcPlus;
  const dailyYield = usdcPlus * (0.05 / 365);
  const apy = totalValue > 0 ? (dailyYield / totalValue) * 365 * 100 : 0;

  return {
    usdc,
    usdcPlus,
    totalValue,
    dailyYield,
    annualizedYield: apy,
    apy,
  };
}

async function getATA(mint: string, owner: string): Promise<PublicKey> {
  const { getAssociatedTokenAddress } = await import("@solana/spl-token");
  return getAssociatedTokenAddress(new PublicKey(mint), new PublicKey(owner));
}
