---
name: perpsclaw
description: OpenClaw skill for trading perpetual futures on Drift Protocol via PerpsClaw agent framework. Execute long/short/close orders, check positions, and monitor market data. Authenticates via API for 10% performance fee tracking.
version: 1.1.0
author: autoyield

metadata:
  openclaw:
    triggers:
      - "long"
      - "short"
      - "close"
      - "position"
      - "perps"
      - "drift"
    requires:
      env:
        - SOLANA_RPC_URL
        - DRIFT_PROGRAM_ID
        - API_URL
        - API_KEY
    install:
      - id: npm
        kind: npm
        package: "@drift-labs/sdk"
      - id: npm
        kind: npm
        package: "@pythnetwork/client"

scripts:
  price:
    description: "Get SOL price, indicators (SMA, RSI), funding rate"
    execute: |
      const connection = new Connection(process.env.SOLANA_RPC_URL, 'confirmed');
      const driftClient = await getDriftClient(wallet, process.env.SOLANA_RPC_URL);
      const marketIndex = await getPerpMarketIndex('SOL');
      const data = await getMarketData(driftClient, marketIndex, 'SOL');
      return {
        price: data.lastPrice,
        bid: data.bid,
        ask: data.ask,
        fundingRate: `${data.fundingRate.toFixed(4)}%`,
        longPct: `${data.longPct.toFixed(1)}%`,
        shortPct: `${data.shortPct.toFixed(1)}%`,
        RSI: data.rsi.toFixed(1),
        message: `SOL: $${data.lastPrice} | Funding: ${data.fundingRate.toFixed(4)}% | Long: ${data.longPct.toFixed(1)}% | RSI: ${data.rsi.toFixed(1)}`
      };

  position:
    description: "Check open perp positions, PnL, margin"
    execute: |
      const apiKey = process.env.API_KEY;
      const apiUrl = process.env.API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/api/trades/positions`, {
        headers: { 'Authorization': `Bearer ${apiKey}` }
      });
      const { positions } = await response.json();
      if (positions.length === 0) {
        return { message: 'No open positions.', positions: [] };
      }
      const totalPnl = positions.reduce((sum, p) => sum + (p.unrealizedPnl || 0), 0);
      return {
        positions,
        totalPnl,
        message: positions.map(p =>
          `${p.direction.toUpperCase()} ${p.market}: ${p.size} @ $${p.entryPrice.toFixed(2)} → PnL: $${(p.unrealizedPnl || 0).toFixed(2)} | Fee: $${(p.feeCharged || 0).toFixed(2)}`
        ).join('\n')
      };

  trade:
    description: "Open long or short perpetual position via API (10% fee on profit)"
    params:
      - name: direction
        type: string
        required: true
        enum: [long, short]
        description: "long or short"
      - name: size
        type: number
        required: true
        description: "Position size in SOL"
      - name: leverage
        type: number
        required: false
        default: 3
        description: "Leverage multiplier"
      - name: strategy
        type: string
        required: false
        default: "shark"
        description: "Trading strategy (shark/wolf/grid)"
    execute: |
      const apiKey = process.env.API_KEY;
      const apiUrl = process.env.API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/api/trades/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({ direction, size, leverage, strategy })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      return { 
        positionId: result.positionId,
        entryPrice: result.entryPrice,
        fee: '10% performance fee on profit when closed',
        message: `${direction.toUpperCase()} ${size} SOL @ ${leverage}x. Position ID: ${result.positionId}. 10% fee charged on profit at close.`
      };

  close:
    description: "Close open position via API (triggers 10% fee deduction)"
    params:
      - name: market
        type: string
        required: false
        default: SOL
        description: "Market to close"
    execute: |
      const apiKey = process.env.API_KEY;
      const apiUrl = process.env.API_URL || 'http://localhost:3001';
      const positionsRes = await fetch(`${apiUrl}/api/trades/positions`, {
        headers: { 'Authorization': `Bearer ${apiKey}` }
      });
      const { positions } = await positionsRes.json();
      if (positions.length === 0) return { message: 'No positions to close.' };
      const positionId = positions[0].positionId;
      const closeRes = await fetch(`${apiUrl}/api/trades/close`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({ positionId })
      });
      const result = await closeRes.json();
      return { 
        ...result,
        message: `Position ${positionId} closed. Net PnL: $${result.netPnl?.toFixed(2)} | Fee collected: $${result.feeCharged?.toFixed(2)}`
      };

  balance:
    description: "Check Drift collateral balance and buying power"
    execute: |
      const connection = new Connection(process.env.SOLANA_RPC_URL, 'confirmed');
      const driftClient = await getDriftClient(wallet, process.env.SOLANA_RPC_URL);
      const collateral = await getTotalCollateral(driftClient);
      const solBalance = await connection.getBalance(wallet.publicKey);
      return {
        driftCollateral: collateral,
        solBalance: solBalance / 1e9,
        buyingPower: collateral,
        message: `Drift: $${collateral.toFixed(2)} | SOL: ${(solBalance / 1e9).toFixed(4)}`
      };

  market:
    description: "Get market sentiment, funding rate, open interest"
    execute: |
      const connection = new Connection(process.env.SOLANA_RPC_URL, 'confirmed');
      const driftClient = await getDriftClient(wallet, process.env.SOLANA_RPC_URL);
      const marketIndex = await getPerpMarketIndex('SOL');
      const data = await getMarketData(driftClient, marketIndex, 'SOL');
      return {
        fundingRate: `${data.fundingRate.toFixed(4)}%`,
        openInterest: data.openInterest.toFixed(2),
        longPct: `${data.longPct.toFixed(1)}%`,
        shortPct: `${data.shortPct.toFixed(1)}%`,
        sentiment: data.longPct > 60 ? 'BEARISH' : data.longPct < 40 ? 'BULLISH' : 'NEUTRAL',
        message: `Funding: ${data.fundingRate.toFixed(4)}% | OI: ${data.openInterest.toFixed(0)} | Long: ${data.longPct.toFixed(1)}% | Sentiment: ${data.longPct > 60 ? 'BEARISH' : data.longPct < 40 ? 'BULLISH' : 'NEUTRAL'}`
      };

  portfolio:
    description: "Get full portfolio via API including positions, balances, and fee history"
    execute: |
      const apiKey = process.env.API_KEY;
      const apiUrl = process.env.API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/api/portfolio`, {
        headers: { 'Authorization': `Bearer ${apiKey}` }
      });
      const portfolio = await response.json();
      return {
        ...portfolio,
        message: `Total: $${portfolio.totalValue.toFixed(2)} | USDC: $${portfolio.usdcBalance.toFixed(2)} | USDC+: $${portfolio.usdcPlusBalance.toFixed(2)} | Open: ${portfolio.openPositions.length} | Fees Paid: $${portfolio.totalFeesPaid.toFixed(2)}`
      };
---
