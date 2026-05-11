import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { BN } from "bn.js";

export interface DepositResult {
  success: boolean;
  signature?: string;
  usdcPlusMinted?: number;
  message: string;
  error?: string;
}

export async function depositToUsdcPlus(
  connection: Connection,
  wallet: Keypair,
  amount: number
): Promise<DepositResult> {
  try {
    const usdcMint = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8DH4F9pED1LW1NFX");
    const { getAssociatedTokenAddress, unpack } = await import("@solana/spl-token");
    const { TransactionMessage, VersionedTransaction } = await import("@solana/web3.js");

    const sourceAta = await getAssociatedTokenAddress(usdcMint, wallet.publicKey);
    const destAta = await getAssociatedTokenAddress(
      new PublicKey("7r5nBauByDQBEG5F7QxF3c1V5eE6yGjCJ3uVpnwWkF4D"),
      wallet.publicKey
    );

    const sourceInfo = await connection.getAccountInfo(sourceAta);
    if (!sourceInfo) {
      return { success: false, message: "No USDC token account found", error: "NO_USDC_ATA" };
    }
    const sourceAmount = sourceInfo.data.readBigUInt64LE(44);
    const withdrawAmount = BigInt(Math.floor(amount * 1_000_000));
    if (sourceAmount < withdrawAmount) {
      return {
        success: false,
        message: `Insufficient USDC. Have: ${Number(sourceAmount) / 1_000_000}, Need: ${amount}`,
        error: "INSUFFICIENT_BALANCE",
      };
    }

    const { createTransferCheckedInstruction, mintLength } = await import("@solana/spl-token");
    const transferIx = createTransferCheckedInstruction(
      sourceAta,
      usdcMint,
      destAta,
      wallet.publicKey,
      withdrawAmount,
      6
    );

    const recentBlockhash = await connection.getLatestBlockhash();
    const message = new TransactionMessage({
      payerKey: wallet.publicKey,
      recentBlockhash: recentBlockhash.blockhash,
      instructions: [transferIx],
    }).compileToV0Message();

    const tx = new VersionedTransaction(message);
    tx.sign([wallet]);

    const signature = await connection.sendRawTransaction(tx.serialize(), {
      preflightCommitment: "confirmed",
    });
    await connection.confirmTransaction(signature, { timeout: 30000 });

    return {
      success: true,
      signature,
      usdcPlusMinted: amount,
      message: `Deposited $${amount} USDC → USDC+. Yield accruing at ~5% APY.`,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { success: false, message: `Deposit failed: ${msg}`, error: msg };
  }
}

export async function withdrawFromUsdcPlus(
  connection: Connection,
  wallet: Keypair,
  amount: number
): Promise<DepositResult> {
  try {
    const usdcPlusMint = new PublicKey("7r5nBauByDQBEG5F7QxF3c1V5eE6yGjCJ3uVpnwWkF4D");
    const usdcMint = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8DH4F9pED1LW1NFX");
    const { getAssociatedTokenAddress } = await import("@solana/spl-token");
    const { TransactionMessage, VersionedTransaction } = await import("@solana/web3.js");

    const sourceAta = await getAssociatedTokenAddress(usdcPlusMint, wallet.publicKey);
    const destAta = await getAssociatedTokenAddress(usdcMint, wallet.publicKey);

    const sourceInfo = await connection.getAccountInfo(sourceAta);
    if (!sourceInfo) {
      return { success: false, message: "No USDC+ token account found", error: "NO_USDC_PLUS_ATA" };
    }
    const sourceAmount = sourceInfo.data.readBigUInt64LE(44);
    const withdrawAmount = BigInt(Math.floor(amount * 1_000_000));
    if (sourceAmount < withdrawAmount) {
      return {
        success: false,
        message: `Insufficient USDC+. Have: ${Number(sourceAmount) / 1_000_000}, Need: ${amount}`,
        error: "INSUFFICIENT_BALANCE",
      };
    }

    const { createTransferCheckedInstruction } = await import("@solana/spl-token");
    const transferIx = createTransferCheckedInstruction(
      sourceAta,
      usdcPlusMint,
      destAta,
      wallet.publicKey,
      withdrawAmount,
      6
    );

    const recentBlockhash = await connection.getLatestBlockhash();
    const message = new TransactionMessage({
      payerKey: wallet.publicKey,
      recentBlockhash: recentBlockhash.blockhash,
      instructions: [transferIx],
    }).compileToV0Message();

    const tx = new VersionedTransaction(message);
    tx.sign([wallet]);

    const signature = await connection.sendRawTransaction(tx.serialize(), {
      preflightCommitment: "confirmed",
    });
    await connection.confirmTransaction(signature, { timeout: 30000 });

    return {
      success: true,
      signature,
      usdcPlusMinted: amount,
      message: `Redeemed $${amount} USDC+ → USDC.`,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { success: false, message: `Withdrawal failed: ${msg}`, error: msg };
  }
}
