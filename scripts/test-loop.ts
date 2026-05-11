import { OODALoop } from '../lib/ooda-loop.js';
import { validateConfig } from '../configs/settings.js';
import { getLoopConfig } from '../configs/settings.js';
import { Keypair } from '@solana/web3.js';
import bs58 from 'bs58';
import * as dotenv from 'dotenv';

dotenv.config();

async function main() {
  validateConfig();

  const wallet = Keypair.fromSecretKey(
    Buffer.from(bs58.decode(process.env.AGENT_WALLET_KEY || process.env.BLOCKRUN_WALLET_KEY!))
  );

  const config = {
    wallet,
    rpcUrl: process.env.SOLANA_RPC_URL!,
    strategy: getLoopConfig().strategy,
    intervalMs: getLoopConfig().intervalMs,
    dryRun: getLoopConfig().dryRun,
    useReflectYield: getLoopConfig().autoCompound,
  };

  const agent = new OODALoop(config);
  await agent.initialize();

  const cycles = 3;
  console.log(`\nRunning ${cycles} test cycles...`);

  for (let i = 0; i < cycles; i++) {
    await agent.runCycle();
    await new Promise(r => setTimeout(r, 5000));
  }

  console.log('\n[TEST] Complete. Agent states:');
  console.log(JSON.stringify({
    initialized: true,
    wallet: wallet.publicKey.toString(),
    strategy: config.strategy,
  }, null, 2));
}

main().catch(console.error);
