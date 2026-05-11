# AutoYield Agent API - Monetization Design

## Overview

Build a paid API layer for the AutoYield DeFi agent. Users pay 10% performance fee on profitable trades. Fee is auto-deducted when positions close with profit.

## Architecture

```
User → API Gateway (Express) → Agent Logic → Solana (Drift/Reflect)
                ↓
         Fee Vault Wallet
         (you control)
```

## Flow

1. User calls `POST /execute` with API key
2. Agent executes trade on user's behalf
3. On profitable close → 10% deducted automatically → sent to fee vault wallet
4. Rest returned to user

## Endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| `/auth/register` | POST | Create account + generate API key |
| `/auth/login` | POST | Validate key, return session |
| `/execute` | POST | Run strategy (shark/wolf/grid) |
| `/positions` | GET | View open positions |
| `/history` | GET | Trade history + realized PnL |
| `/portfolio` | GET | Total balance + value |
| `/withdraw` | POST | Pull funds back to user wallet |

## Pricing

- **Performance fee**: 10% of realized profit per closed trade
- **Base access**: Free tier with rate limits, paid tiers for higher limits
- Fee auto-deducted from profitable position close before returning remainder to user

## Components

### Fee Tracker
- Monitors each position
- Calculates 10% on profit (profit = close value - open value - fees)
- Triggers fee transfer on position close

### Vault Service
- Holds deducted fees
- Tracks per-user fee balances
- Manages fee vault wallet

### API Key Service
- Generate/validate keys
- Rate limiting (100 calls/min default)
- Per-user quotas

### Auth
- API key in header: `Authorization: Bearer <key>`
- Withdrawal requires signed message (not just API key)

## Security

- API key required for all endpoints
- Rate limiting per key
- Withdrawal requires additional signature verification
- All Solana transactions signed client-side

## Tech Stack

- Express.js for API server
- SQLite for user/key storage (can upgrade to Postgres later)
- Existing agent logic in `lib/ooda-loop.ts`, `lib/drift.ts`, `lib/reflect.ts`
- Existing Telegram bot as reference for commands