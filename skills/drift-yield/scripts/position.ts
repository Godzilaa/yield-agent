import { Connection } from "@solana/web3.js";
import { createDriftClient, getPositions, getTotalCollateral, getMarketData } from "./market.js";

export interface PositionStatus {
  positions: Awaited<ReturnType<typeof getPositions>>;
  totalCollateral: number;
  totalPnL: number;
  buyingPower: number;
  message: string;
}

export async function getPositionStatus(connection: Connection, wallet: any, symbol: string = "SOL"): Promise<PositionStatus> {
  const client = await createDriftClient(connection, wallet);
  const positions = await getPositions(client);
  const totalCollateral = await getTotalCollateral(client);
  const totalPnL = positions.reduce((sum, p) => sum + p.unrealizedPnL, 0);

  if (positions.length === 0) {
    return {
      positions,
      totalCollateral,
      totalPnL: 0,
      buyingPower: totalCollateral,
      message: `No open ${symbol} positions. Buying power: $${totalCollateral.toFixed(2)}`,
    };
  }

  const positionLines = positions.map((p) =>
    `  ${p.direction.toUpperCase()} ${p.size} SOL @ $${p.entryPrice.toFixed(2)} → $${p.currentPrice.toFixed(2)} | PnL: $${p.unrealizedPnL.toFixed(2)} | ${p.leverage.toFixed(1)}x`
  );

  return {
    positions,
    totalCollateral,
    totalPnL,
    buyingPower: totalCollateral + totalPnL,
    message: [
      `Open positions:`,
      ...positionLines,
      `Total PnL: $${totalPnL.toFixed(2)} | Collateral: $${totalCollateral.toFixed(2)}`,
    ].join("\n"),
  };
}

export async function getMarketStatus(connection: Connection, wallet: any, symbol: string = "SOL"): Promise<string> {
  const client = await createDriftClient(connection, wallet);
  const data = await getMarketData(client, symbol);
  const sentiment = data.longPct > 60 ? "BEARISH" : data.longPct < 40 ? "BULLISH" : "NEUTRAL";

  return [
    `${symbol}-PERP Market:`,
    `  Bid/Ask: $${data.bid.toFixed(2)} / $${data.ask.toFixed(2)}`,
    `  Funding: ${data.fundingRate >= 0 ? "+" : ""}${data.fundingRate.toFixed(4)}%`,
    `  OI: ${data.openInterest.toFixed(0)} SOL`,
    `  Long/Short: ${data.longPct.toFixed(1)}% / ${data.shortPct.toFixed(1)}%`,
    `  Sentiment: ${sentiment}`,
  ].join("\n");
}
