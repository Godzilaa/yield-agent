import { Connection } from "@solana/web3.js";
import { getReflectBalances } from "./balance.js";
import { depositToUsdcPlus } from "./deposit.js";

export interface CompoundResult {
  success: boolean;
  message: string;
  newYield?: number;
  error?: string;
}

export async function compoundYield(
  connection: Connection,
  wallet: any,
  minBalance: number = 1
): Promise<CompoundResult> {
  const balances = await getReflectBalances(connection, wallet.publicKey);

  if (balances.usdcPlus < minBalance) {
    return {
      success: false,
      message: `USDC+ balance ($${balances.usdcPlus.toFixed(2)}) below minimum ($${minBalance}). No yield to compound.`,
      error: "BALANCE_TOO_LOW",
    };
  }

  if (balances.dailyYield < 0.001) {
    return {
      success: true,
      message: `Yield accruing passively. Daily yield: $${balances.dailyYield.toFixed(4)}. No action needed.`,
    };
  }

  return {
    success: true,
    message: `USDC+ accruing yield automatically at ${balances.apy.toFixed(2)}% APY. No manual compounding needed.`,
    newYield: balances.dailyYield,
  };
}
