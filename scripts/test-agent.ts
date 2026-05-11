import fetch from 'node-fetch';

const API_URL = 'http://localhost:3001';
const WALLET_ADDRESS = '7xK3w1YmJk8vN3f9L5mP2qR6tY8hJ3sA4dG6uX9kMnB2vL5cZ1wE8xT3qH7rF4';

async function apiRequest(endpoint: string, options: any = {}, apiKey?: string) {
  const headers = {
    'Content-Type': 'application/json',
    ...(apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {})
  };
  
  const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  const data = await res.json();
  
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

async function testAgent() {
  console.log('═══════════════════════════════════════════════');
  console.log('        AUTOYIELD AGENT API TEST');
  console.log('═══════════════════════════════════════════════\n');

  let apiKey: string;

  console.log('[1] Authenticate user...');
  try {
    const result = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ walletAddress: WALLET_ADDRESS })
    });
    apiKey = result.apiKey;
    console.log('  ✓ Registered & logged in');
  } catch (err: any) {
    if (err.message === 'User already exists') {
      const result = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ walletAddress: WALLET_ADDRESS })
      });
      apiKey = result.apiKey.keyId;
      console.log('  ✓ Logged in');
    } else throw err;
  }

  console.log('\n[2] Create trading agent (shark strategy)...');
  const agent = await apiRequest('/api/agent/create', {
    method: 'POST',
    body: JSON.stringify({ 
      strategy: 'shark',
      maxLeverage: 5,
      maxPositionSize: 10,
      stopLossPct: 0.05,
      takeProfitPct: 0.10
    })
  }, apiKey);
  console.log(`  ✓ Agent ID: ${agent.agent.agentId}`);
  console.log(`  ✓ Strategy: ${agent.agent.strategy}`);
  console.log(`  ✓ Max Leverage: ${agent.agent.maxLeverage}x`);
  const agentId = agent.agent.agentId;

  console.log('\n[3] Start agent...');
  const start = await apiRequest(`/api/agent/${agentId}/start`, { method: 'POST' }, apiKey);
  console.log(`  ✓ Status: ${start.status}`);

  console.log('\n[4] Execute LONG trade (3x leverage, 1.5 SOL)...');
  const trade1 = await apiRequest('/api/agent/trade', {
    method: 'POST',
    body: JSON.stringify({ agentId, direction: 'long', size: 1.5, leverage: 3 })
  }, apiKey);
  console.log(`  ✓ Position ID: ${trade1.positionId}`);
  console.log(`  ✓ Entry Price: $${trade1.entryPrice.toFixed(2)}`);
  console.log(`  ✓ Direction: ${trade1.direction.toUpperCase()}`);
  console.log(`  ⚠️  Note: ${trade1.feeNote}`);
  const positionId1 = trade1.positionId;

  console.log('\n[5] Execute SHORT trade (2x leverage, 2 SOL)...');
  const trade2 = await apiRequest('/api/agent/trade', {
    method: 'POST',
    body: JSON.stringify({ agentId, direction: 'short', size: 2.0, leverage: 2 })
  }, apiKey);
  console.log(`  ✓ Position ID: ${trade2.positionId}`);
  console.log(`  ✓ Entry Price: $${trade2.entryPrice.toFixed(2)}`);
  const positionId2 = trade2.positionId;

  console.log('\n[6] List all agents...');
  const agents = await apiRequest('/api/agent/list', {}, apiKey);
  console.log(`  ✓ Active agents: ${agents.agents.length}`);

  console.log('\n[7] Change strategy to wolf (mean reversion)...');
  const changeStrat = await apiRequest(`/api/agent/${agentId}/strategy`, {
    method: 'POST',
    body: JSON.stringify({ strategy: 'wolf' })
  }, apiKey);
  console.log(`  ✓ Strategy changed to: ${changeStrat.strategy}`);

  console.log('\n[8] Close first position (triggers 10% performance fee)...');
  const close1 = await apiRequest('/api/agent/close', {
    method: 'POST',
    body: JSON.stringify({ agentId, positionId: positionId1 })
  }, apiKey);
  console.log(`  ✓ Fee Charged: $${close1.feeCharged?.toFixed(4) || 0}`);
  console.log(`  ✓ Net PnL: $${close1.netPnl?.toFixed(4) || 0}`);
  
  console.log('\n[9] Check portfolio with all fees...');
  const portfolio = await apiRequest('/api/portfolio', {}, apiKey);
  console.log(`  ✓ Total Value: $${portfolio.totalValue.toFixed(2)}`);
  console.log(`  ✓ Total Fees Paid: $${portfolio.totalFeesPaid.toFixed(4)}`);

  console.log('\n[10] Stop agent...');
  const stop = await apiRequest(`/api/agent/${agentId}/stop`, { method: 'POST' }, apiKey);
  console.log(`  ✓ Status: ${stop.status}`);

  console.log('\n' + '═'.repeat(50));
  console.log('✅ AGENT TEST COMPLETE!');
  console.log('═'.repeat(50));
  console.log('\n📊 REVENUE SUMMARY');
  console.log('   ├─ Subscription: $49/mo (Pro tier)');
  console.log('   ├─ Performance Fees: $' + (portfolio.totalFeesPaid || 0).toFixed(4));
  console.log('   │   └─ From position ' + positionId1.slice(0,8) + '...');
  console.log('   └─ Agent Active: Yes (Strategy: wolf)');
  console.log('\n🎯 Your income streams:');
  console.log('   1. Monthly subscription ($49)');
  console.log('   2. 10% performance fee on profitable trades');
  console.log('\n💡 Next: Connect to real Solana/Drift for live trading');
}

testAgent().catch(err => {
  console.error('\n❌ Test failed:', err.message);
  process.exit(1);
});