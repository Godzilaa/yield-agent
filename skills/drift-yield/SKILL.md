---
name: drift-yield
description: Drift Protocol perpetual futures trading for OpenClaw agents. Open/close perp positions on SOL, BTC, ETH — check positions, margin, market data. Powers the AutoYield agent's trading layer.
version: 1.0.0
author: autoyield
readme: ""

metadata:
  openclaw:
    triggers:
      - "long"
      - "short"
      - "close position"
      - "perp"
      - "drift"
      - "position"
      - "market data"
    requires:
      env:
        - SOLANA_RPC_URL
        - DRIFT_PROGRAM_ID
    install:
      - id: npm
        kind: npm
        package: "@drift-labs/sdk"
      - id: npm
        kind: npm
        package: "@solana/web3.js"
      - id: npm
        kind: npm
        package: "bn.js"

functions:
  drift-price:
    description: "Get SOL price, funding rate, long/short ratio, and market sentiment"
    parameters:
      - name: symbol
        type: string
        required: false
        default: SOL
        description: Market symbol (SOL, BTC, ETH)
    returns:
      type: object
      properties:
        bid:
          type: number
        ask:
          type: number
        lastPrice:
          type: number
        fundingRate:
          type: number
        longPct:
          type: number
        shortPct:
          type: number
        message:
          type: string
    execute: |
      const { Connection, Keypair } = require("@solana/web3.js");
      const { createDriftClient, getMarketData } = require("./scripts/market.js");

      const connection = new Connection(process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com");
      const wallet = Keypair.generate();
      const client = await createDriftClient(connection, wallet);
      const data = await getMarketData(client, symbol || "SOL");
      return {
        bid: data.bid,
        ask: data.ask,
        lastPrice: data.lastPrice,
        fundingRate: data.fundingRate,
        longPct: data.longPct,
        shortPct: data.shortPct,
        message: `SOL: $${data.lastPrice} | Funding: ${data.fundingRate.toFixed(4)}% | Long: ${data.longPct.toFixed(1)}% | Sentiment: ${data.longPct > 60 ? "BEARISH" : data.longPct < 40 ? "BULLISH" : "NEUTRAL"}`,
      };

  drift-position:
    description: "Check open perp positions, unrealized PnL, and buying power"
    parameters:
      - name: wallet_b58
        type: string
        required: true
        description: Base58-encoded wallet private key
      - name: symbol
        type: string
        required: false
        default: SOL
        description: Market symbol
    returns:
      type: object
      properties:
        positions:
          type: array
        totalCollateral:
          type: number
        totalPnL:
          type: number
        buyingPower:
          type: number
        message:
          type: string
    execute: |
      const { Connection, Keypair } = require("@solana/web3.js");
      const { getPositionStatus } = require("./scripts/position.js");

      const connection = new Connection(process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com");
      const wallet = Keypair.fromSecretKey(Buffer.from(Buffer.from(wallet_b58, "base58")));
      const status = await getPositionStatus(connection, wallet, symbol || "SOL");
      return status;

  drift-trade:
    description: "Open a long or short perpetual position on Drift"
    parameters:
      - name: wallet_b58
        type: string
        required: true
        description: Base58-encoded wallet private key
      - name: direction
        type: string
        required: true
        enum: [long, short]
        description: "long or short"
      - name: size
        type: number
        required: true
        description: Position size in SOL
      - name: leverage
        type: number
        required: false
        default: 3
        description: Leverage multiplier
      - name: symbol
        type: string
        required: false
        default: SOL
        description: Market symbol
    returns:
      type: object
      properties:
        success:
          type: boolean
        signature:
          type: string
        direction:
          type: string
        size:
          type: number
        leverage:
          type: number
        message:
          type: string
        error:
          type: string
    execute: |
      const { Connection, Keypair } = require("@solana/web3.js");
      const { openPosition } = require("./scripts/trade.js");

      const connection = new Connection(process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com");
      const wallet = Keypair.fromSecretKey(Buffer.from(Buffer.from(wallet_b58, "base58")));
      const result = await openPosition({
        connection,
        wallet,
        symbol: symbol || "SOL",
        direction,
        sizeInSol: size,
        leverage: leverage || 3,
      });
      return result;

  drift-close:
    description: "Close an open perp position"
    parameters:
      - name: wallet_b58
        type: string
        required: true
        description: Base58-encoded wallet private key
      - name: symbol
        type: string
        required: false
        default: SOL
        description: Market symbol
    returns:
      type: object
      properties:
        success:
          type: boolean
        signature:
          type: string
        message:
          type: string
        error:
          type: string
    execute: |
      const { Connection, Keypair } = require("@solana/web3.js");
      const { closePosition } = require("./scripts/trade.js");

      const connection = new Connection(process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com");
      const wallet = Keypair.fromSecretKey(Buffer.from(Buffer.from(wallet_b58, "base58")));
      const result = await closePosition(connection, wallet, symbol || "SOL");
      return result;

  drift-balance:
    description: "Check Drift collateral balance and buying power"
    parameters:
      - name: wallet_b58
        type: string
        required: true
        description: Base58-encoded wallet private key
    returns:
      type: object
      properties:
        totalCollateral:
          type: number
        message:
          type: string
    execute: |
      const { Connection, Keypair } = require("@solana/web3.js");
      const { createDriftClient, getTotalCollateral } = require("./scripts/market.js");

      const connection = new Connection(process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com");
      const wallet = Keypair.fromSecretKey(Buffer.from(Buffer.from(wallet_b58, "base58")));
      const client = await createDriftClient(connection, wallet);
      const collateral = await getTotalCollateral(client);
      return {
        totalCollateral: collateral,
        message: `Drift collateral: $${collateral.toFixed(2)}`,
      };

  drift-market:
    description: "Get full market data — funding rate, open interest, long/short ratio, sentiment"
    parameters:
      - name: wallet_b58
        type: string
        required: true
        description: Base58-encoded wallet private key
      - name: symbol
        type: string
        required: false
        default: SOL
        description: Market symbol
    returns:
      type: object
      properties:
        fundingRate:
          type: number
        openInterest:
          type: number
        longPct:
          type: number
        sentiment:
          type: string
        message:
          type: string
    execute: |
      const { Connection, Keypair } = require("@solana/web3.js");
      const { createDriftClient, getMarketData } = require("./scripts/market.js");

      const connection = new Connection(process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com");
      const wallet = Keypair.fromSecretKey(Buffer.from(Buffer.from(wallet_b58, "base58")));
      const client = await createDriftClient(connection, wallet);
      const data = await getMarketData(client, symbol || "SOL");
      const sentiment = data.longPct > 60 ? "BEARISH" : data.longPct < 40 ? "BULLISH" : "NEUTRAL";
      return {
        fundingRate: data.fundingRate,
        openInterest: data.openInterest,
        longPct: data.longPct,
        sentiment,
        message: `Funding: ${data.fundingRate.toFixed(4)}% | OI: ${data.openInterest.toFixed(0)} SOL | Long: ${data.longPct.toFixed(1)}% | Sentiment: ${sentiment}`,
      };
---
