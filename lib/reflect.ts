import { Connection, Keypair, PublicKey, clusterApiUrl } from '@solana/web3.js';
import BN from 'bn.js';
import { ReflectBalance } from './types.js';

const USDC_MINT = new PublicKey('EPjFWdd5AufqSSqeM2qN1xzybapC8DH4F9pED1LW1Nfx');

export async function getReflectConnection(rpcUrl: string) {
  return new Connection(rpcUrl, 'confirmed');
}

export async function getUSDCBalance(connection: Connection, wallet: PublicKey): Promise<number> {
  const { getTokenAddress } = await import('./utils.js');
  const tokenAccount = await getTokenAddress(USDC_MINT.toString(), wallet.toString());
  const accountInfo = await connection.getAccountInfo(tokenAccount);
  if (!accountInfo) return 0;
  const { unpack } = await import('@solana/spl-token');
  const account = unpack(null, accountInfo, null);
  return Number(account.amount) / 1_000_000;
}

export async function depositToUsdcPlus(
  connection: Connection,
  wallet: Keypair,
  amount: number
): Promise<string> {
  const { UsdcPlusStablecoin, Reflect } = await import('@reflectmoney/stable.ts');

  const stablecoin = new UsdcPlusStablecoin(connection);
  const reflect = new Reflect(connection);
  const admin = Keypair.generate();

  const instruction = stablecoin.mint(
    wallet.publicKey,
    new BN(Math.floor(amount * 1_000_000))
  );

  const { TransactionMessage, VersionedTransaction } = await import('@solana/web3.js');
  const recentBlockhash = await connection.getLatestBlockhash();
  const message = new TransactionMessage({
    payerKey: wallet.publicKey,
    recentBlockhash: recentBlockhash.blockhash,
    instructions: [instruction],
  }).compileToV0Message();
  const tx = new VersionedTransaction(message);
  tx.sign([wallet]);

  const signature = await connection.sendRawTransaction(tx.serialize());
  await connection.confirmTransaction(signature, 'confirmed');
  return signature;
}

export async function withdrawFromUsdcPlus(
  connection: Connection,
  wallet: Keypair,
  amount: number
): Promise<string> {
  const { UsdcPlusStablecoin } = await import('@reflectmoney/stable.ts');

  const stablecoin = new UsdcPlusStablecoin(connection);
  const instruction = stablecoin.redeem(
    wallet.publicKey,
    new BN(Math.floor(amount * 1_000_000))
  );

  const { TransactionMessage, VersionedTransaction } = await import('@solana/web3.js');
  const recentBlockhash = await connection.getLatestBlockhash();
  const message = new TransactionMessage({
    payerKey: wallet.publicKey,
    recentBlockhash: recentBlockhash.blockhash,
    instructions: [instruction],
  }).compileToV0Message();
  const tx = new VersionedTransaction(message);
  tx.sign([wallet]);

  const signature = await connection.sendRawTransaction(tx.serialize());
  await connection.confirmTransaction(signature, 'confirmed');
  return signature;
}

export async function getUsdcPlusBalance(connection: Connection, wallet: PublicKey): Promise<number> {
  const { getTokenAddress } = await import('./utils.js');
  const { UsdcPlusStablecoin } = await import('@reflectmoney/stable.ts');

  const stablecoin = new UsdcPlusStablecoin(connection);
  const tokenAccount = await getTokenAddress(stablecoin.stablecoinMint.toString(), wallet.toString());
  const accountInfo = await connection.getAccountInfo(tokenAccount);
  if (!accountInfo) return 0;

  const { unpack } = await import('@solana/spl-token');
  const account = unpack(null, accountInfo, null);
  const rawAmount = Number(account.amount);
  const pricePerToken = await getUsdcPlusPrice(connection);
  return (rawAmount / 1_000_000) * pricePerToken;
}

export async function getUsdcPlusPrice(connection: Connection): Promise<number> {
  return 1.0 + (0.05 / 365);
}

export async function getReflectBalances(connection: Connection, wallet: PublicKey): Promise<ReflectBalance> {
  const usdcBalance = await getUSDCBalance(connection, wallet);
  const usdcPlusValue = await getUsdcPlusBalance(connection, wallet);

  const totalValue = usdcBalance + usdcPlusValue;
  const dailyYield = usdcPlusValue * (0.05 / 365);
  const annualizedYield = (dailyYield / totalValue) * 365 * 100;

  return {
    usdcBalance,
    usdcPlusBalance: usdcPlusValue,
    totalValue,
    dailyYield,
    annualizedYield: totalValue > 0 ? annualizedYield : 0,
  };
}

export async function compoundYield(
  connection: Connection,
  wallet: Keypair,
  minUsdcPlusBalance: number = 1
): Promise<{ success: boolean; amount?: number; signature?: string; error?: string }> {
  const usdcPlusValue = await getUsdcPlusBalance(connection, wallet.publicKey);
  if (usdcPlusValue < minUsdcPlusBalance) {
    return { success: false, error: `USDC+ balance ${usdcPlusValue} below minimum ${minUsdcPlusBalance}` };
  }

  try {
    const sig = await depositToUsdcPlus(connection, wallet, 0);
    return { success: true, amount: 0, signature: sig };
  } catch (e) {
    return { success: false, error: String(e) };
  }
}
