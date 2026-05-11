import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { OODALoop, OODAContext } from "../lib/ooda-loop.js";
import { getRiskConfig, getLoopConfig } from "../configs/settings.js";

export interface TelegramCommand {
  command: string;
  params: string[];
  raw: string;
}

export function parseCommand(text: string): TelegramCommand {
  const parts = text.trim().split(/\s+/);
  return {
    command: parts[0]?.replace("/", "").toLowerCase() || "",
    params: parts.slice(1),
    raw: text,
  };
}

export interface CommandResult {
  text: string;
  reply_markup?: any;
  parse_mode?: "MarkdownV2" | "HTML";
}

export async function handleCommand(
  cmd: TelegramCommand,
  wallet: Keypair,
  rpcUrl: string
): Promise<CommandResult> {
  const { command, params } = cmd;
  const connection = new Connection(rpcUrl, "confirmed");

  switch (command) {
    case "start":
    case "help":
      return {
        text: `*AutoYield Agent* — DeFi Autopilot\n\nCommands:\n/deposit <amount> — Deposit USDC → USDC+\n/withdraw <amount> — Withdraw USDC+ → USDC\n/balance — Check all balances\n/yield — Check USDC+ yield\n/position — Check perp positions\n/long <sol> — Open long position\n/short <sol> — Open short position\n/close — Close position\n/strategy <shark|wolf|grid> — Set strategy\n/status — Full status`,
      };

    case "balance": {
      const { getReflectBalances } = await import("../skills/reflect-yield/scripts/balance.js");
      const { createDriftClient, getTotalCollateral } = await import("../skills/drift-yield/scripts/market.js");
      const client = await createDriftClient(connection, wallet);
      const [reflect, collateral] = await Promise.all([
        getReflectBalances(connection, wallet.publicKey),
        getTotalCollateral(client),
      ]);
      const solBalance = await connection.getBalance(wallet.publicKey);
      return {
        text: `*Portfolio*\nSOL: *${(solBalance / 1e9).toFixed(4)}*\nUSDC: *$${reflect.usdc.toFixed(2)}*\nUSDC+: *$${reflect.usdcPlus.toFixed(2)}*\nDrift: *$${collateral.toFixed(2)}*\n*Total: $${(reflect.totalValue + collateral).toFixed(2)}*`,
      };
    }

    case "yield": {
      const { getReflectBalances } = await import("../skills/reflect-yield/scripts/balance.js");
      const reflect = await getReflectBalances(connection, wallet.publicKey);
      return {
        text: `*USDC+ Yield*\nBalance: *$${reflect.usdcPlus.toFixed(2)}*\nAPY: *${reflect.apy.toFixed(2)}%*\nDaily: *$${reflect.dailyYield.toFixed(4)}*`,
      };
    }

    case "position": {
      const { createDriftClient, getPositions } = await import("../skills/drift-yield/scripts/market.js");
      const client = await createDriftClient(connection, wallet);
      const positions = await getPositions(client);
      if (positions.length === 0) {
        return { text: "No open positions" };
      }
      const lines = positions.map(
        (p) => `${p.direction.toUpperCase()} ${p.size} SOL @ $${p.entryPrice.toFixed(2)} | PnL: $${p.unrealizedPnL.toFixed(2)} | ${p.leverage.toFixed(1)}x`
      );
      const total = positions.reduce((s, p) => s + p.unrealizedPnL, 0);
      return { text: `*Positions*\n${lines.join("\n")}\n\nTotal PnL: *$${total.toFixed(2)}*` };
    }

    case "long": {
      const size = parseFloat(params[0]);
      if (!size || size <= 0) return { text: "Usage: /long <SOL_amount>" };
      const { openPosition } = await import("../skills/drift-yield/scripts/trade.js");
      const result = await openPosition({ connection, wallet, symbol: "SOL", direction: "long", sizeInSol: size, leverage: 3 });
      return { text: result.success ? `*LONG opened*\n${result.message}` : `*Error*\n${result.error}` };
    }

    case "short": {
      const size = parseFloat(params[0]);
      if (!size || size <= 0) return { text: "Usage: /short <SOL_amount>" };
      const { openPosition } = await import("../skills/drift-yield/scripts/trade.js");
      const result = await openPosition({ connection, wallet, symbol: "SOL", direction: "short", sizeInSol: size, leverage: 2 });
      return { text: result.success ? `*SHORT opened*\n${result.message}` : `*Error*\n${result.error}` };
    }

    case "close": {
      const { closePosition } = await import("../skills/drift-yield/scripts/trade.js");
      const result = await closePosition(connection, wallet, "SOL");
      return { text: result.success ? `*Position closed*\n${result.message}` : `*Error*\n${result.error}` };
    }

    case "status": {
      const { createDriftClient, getTotalCollateral } = await import("../skills/drift-yield/scripts/market.js");
      const { getReflectBalances } = await import("../skills/reflect-yield/scripts/balance.js");
      const client = await createDriftClient(connection, wallet);
      const [reflect, collateral, positions] = await Promise.all([
        getReflectBalances(connection, wallet.publicKey),
        getTotalCollateral(client),
        import("../skills/drift-yield/scripts/market.js").then(m => m.getPositions(client)),
      ]);
      const strategy = getLoopConfig().strategy;
      const totalPnL = positions.reduce((s, p) => s + p.unrealizedPnL, 0);
      return {
        text: `*Agent Status*\nStrategy: *${strategy.toUpperCase()}*\nUSDC+: *$${reflect.usdcPlus.toFixed(2)}* @ ${reflect.apy.toFixed(2)}% APY\nDrift: *$${collateral.toFixed(2)}*\nOpen positions: *${positions.length}*\nTotal PnL: *$${totalPnL.toFixed(2)}*`,
      };
    }

    default:
      return { text: `Unknown command: /${command}\nSend /help for commands.` };
  }
}

export interface AgentMetrics {
  cycleCount: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  totalPnL: number;
  dailyPnL: number;
  currentStrategy: string;
  circuitBreakerActive: boolean;
  lastError: string | null;
}

export function getAgentMetrics(state: any): AgentMetrics {
  return {
    cycleCount: 0,
    totalTrades: 0,
    winningTrades: 0,
    losingTrades: 0,
    totalPnL: state.totalPnL || 0,
    dailyPnL: state.dailyPnL || 0,
    currentStrategy: getLoopConfig().strategy,
    circuitBreakerActive: state.circuitBreakerTriggered || false,
    lastError: state.errors?.[state.errors.length - 1] || null,
  };
}
