import "dotenv/config";
import { Connection, Keypair } from "@solana/web3.js";
import { OODALoop } from "../lib/ooda-loop.js";
import { validateConfig } from "./configs/settings.js";
import { getLoopConfig } from "./configs/settings.js";
import { Telegraf } from "telegraf";
import { handleCommand, parseCommand } from "../lib/telegram-commands.js";

async function main() {
  console.log("=== AutoYield Agent ===");
  console.log(`Started: ${new Date().toISOString()}\n`);

  validateConfig();

  const wallet = Keypair.fromSecretKey(
    Buffer.from(process.env.AGENT_WALLET_KEY!, "base64")
  );
  console.log(`[WALLET] ${wallet.publicKey.toString()}`);

  const rpcUrl = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
  const connection = new Connection(rpcUrl, "confirmed");
  const loopConfig = getLoopConfig();

  const agent = new OODALoop({
    connection,
    wallet,
    strategy: loopConfig.strategy,
    intervalMs: loopConfig.intervalMs,
    dryRun: loopConfig.dryRun,
    autoCompound: loopConfig.autoCompound,
  });

  await agent.initialize();
  agent.start();

  if (process.env.TELEGRAM_BOT_TOKEN) {
    const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

    bot.command("start", (ctx) => ctx.reply("AutoYield Agent online. /help"));
    bot.command("help", (ctx) => ctx.reply(handleCommand({ command: "help", params: [], raw: "" }, wallet, rpcUrl).text));

    bot.on("text", async (ctx) => {
      const cmd = parseCommand(ctx.message.text);
      if (cmd.command.startsWith("/")) {
        const result = await handleCommand(cmd, wallet, rpcUrl);
        ctx.reply(result.text, { parse_mode: result.parse_mode });
      }
    });

    bot.launch();
    console.log("[TELEGRAM] Bot started");
    process.once("SIGINT", () => bot.stop("SIGINT"));
    process.once("SIGTERM", () => bot.stop("SIGTERM"));
  }

  console.log("\n[READY] Agent running. Press Ctrl+C to stop.");
  await new Promise(() => {});
}

main().catch(console.error);
