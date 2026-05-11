import "dotenv/config";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import bs58 from "bs58";
import { getAssociatedTokenAddress, getAccount } from "@solana/spl-token";

const DRIFT_PROGRAM_ID = new PublicKey("ioPLPPRsMRg2sT5kiL5RM4QUQaRd4SkFMhcXEkeJQWp");
const USDC_MINT = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8DH4F9pED1LW1NFX");
const USER_STATS_PDA = new PublicKey("3bRgS2pSSYdwdL5C1M1VqwKqak9hR1sGd8DfgqFYYzSn");

async function main() {
  const rpcUrl = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
  const wallet = Keypair.fromSecretKey(bs58.decode(process.env.AGENT_WALLET_KEY!));
  
  console.log(`[WALLET] ${wallet.publicKey.toString()}`);
  
  const connection = new Connection(rpcUrl, "confirmed");
  
  const [userStatsPubkey] = PublicKey.findProgramAddressSync(
    [wallet.publicKey.toBuffer(), Buffer.from("user_stats")],
    DRIFT_PROGRAM_ID
  );
  
  const [userAccountPubkey] = PublicKey.findProgramAddressSync(
    [wallet.publicKey.toBuffer(), Buffer.from("user")],
    DRIFT_PROGRAM_ID
  );
  
  console.log(`[PDA] User Account: ${userAccountPubkey.toString()}`);
  console.log(`[PDA] User Stats: ${userStatsPubkey.toString()}`);
  
  const userAccountInfo = await connection.getAccountInfo(userAccountPubkey);
  const userStatsInfo = await connection.getAccountInfo(userStatsPubkey);
  
  console.log(`[CHECK] User Account exists: ${userAccountInfo !== null}`);
  console.log(`[CHECK] User Stats exists: ${userStatsInfo !== null}`);
  
  const usdcAta = await getAssociatedTokenAddress(USDC_MINT, wallet.publicKey);
  
  try {
    const usdcAccount = await getAccount(connection, usdcAta);
    console.log(`[USDC] Token account exists`);
    const balance = await connection.getTokenAccountBalance(usdcAta);
    console.log(`[USDC] Balance: ${balance.value.uiAmount} USDC`);
  } catch {
    console.log(`[USDC] No token account found`);
  }
  
  if (!userAccountInfo) {
    console.log("\n[ACTION] Need to create Drift account and deposit collateral.");
    console.log("[INFO] Please run the agent - it will create the account automatically.");
  } else {
    console.log("\n[STATUS] Drift account exists. Ready to trade.");
  }
  
  process.exit(0);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});