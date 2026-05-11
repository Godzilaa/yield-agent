const http = require('http');

const API_URL = 'localhost';
const PORT = 3001;
const WALLET_ADDRESS = '7xK3w1YmJk8vN3f9L5mP2qR6tY8hJ3sA4dG6uX9kMnB2vL5cZ1wE8xT3qH7rF4';

function apiRequest(endpoint, options = {}, apiKey) {
  return new Promise((resolve, reject) => {
    const body = options.body ? JSON.stringify(options.body) : null;
    const headers = {
      'Content-Type': 'application/json',
      ...(apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {})
    };
    
    const req = http.request({
      hostname: API_URL,
      port: PORT,
      path: endpoint,
      method: options.method || 'GET',
      headers
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (!res.statusCode || res.statusCode >= 400) {
            reject(new Error(json.error || 'Request failed'));
          } else {
            resolve(json);
          }
        } catch (e) {
          reject(new Error('Invalid response'));
        }
      });
    });
    
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function testAgent() {
  console.log('═══════════════════════════════════════════════');
  console.log('        AUTOYIELD AGENT API TEST');
  console.log('═══════════════════════════════════════════════\n');

  let apiKey;

  console.log('[1] Authenticate user...');
  console.log('   Connecting to:', `http://${API_URL}:${PORT}/api/auth/register`);
  try {
    const result = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { walletAddress: WALLET_ADDRESS }
    });
    apiKey = result.apiKey;
    console.log('  ✓ Registered');
  } catch (err) {
    console.log('  Error:', err.message);
    console.log('  Stack:', err.stack);
    throw err;
  }

  console.log('\n[2] Create trading agent (shark strategy)...');
  const agent = await apiRequest('/api/agent/create', {
    method: 'POST',
    body: { strategy: 'shark', maxLeverage: 5 }
  }, apiKey);
  console.log(`  ✓ Agent ID: ${agent.agent.agentId.slice(0, 8)}...`);
  console.log(`  ✓ Strategy: ${agent.agent.strategy}`);
  const agentId = agent.agent.agentId;

  console.log('\n[3] Start agent...');
  const start = await apiRequest(`/api/agent/${agentId}/start`, { method: 'POST' }, apiKey);
  console.log(`  ✓ Status: ${start.status}`);

  console.log('\n[4] Execute LONG trade (3x, 1.5 SOL)...');
  const trade1 = await apiRequest('/api/agent/trade', {
    method: 'POST',
    body: { agentId, direction: 'long', size: 1.5, leverage: 3 }
  }, apiKey);
  console.log(`  ✓ Position: ${trade1.positionId.slice(0, 8)}...`);
  console.log(`  ✓ Entry: $${trade1.entryPrice.toFixed(2)}`);
  console.log(`  ⚠️  ${trade1.feeNote}`);
  const positionId1 = trade1.positionId;

  console.log('\n[5] Execute SHORT trade (2x, 2 SOL)...');
  const trade2 = await apiRequest('/api/agent/trade', {
    method: 'POST',
    body: { agentId, direction: 'short', size: 2.0, leverage: 2 }
  }, apiKey);
  console.log(`  ✓ Position: ${trade2.positionId.slice(0, 8)}...`);
  const positionId2 = trade2.positionId;

  console.log('\n[6] Close first position (triggers 10% fee)...');
  const close1 = await apiRequest('/api/agent/close', {
    method: 'POST',
    body: { agentId, positionId: positionId1 }
  }, apiKey);
  console.log(`  ✓ Fee: $${close1.feeCharged?.toFixed(4) || 0}`);
  console.log(`  ✓ Net PnL: $${close1.netPnl?.toFixed(4) || 0}`);

  console.log('\n[7] Check portfolio...');
  const portfolio = await apiRequest('/api/portfolio', {}, apiKey);
  console.log(`  ✓ Total Value: $${portfolio.totalValue.toFixed(2)}`);
  console.log(`  ✓ Fees Collected: $${portfolio.totalFeesPaid.toFixed(4)}`);

  console.log('\n[8] List agents...');
  const agents = await apiRequest('/api/agent/list', {}, apiKey);
  console.log(`  ✓ Active agents: ${agents.agents.length}`);

  console.log('\n' + '═'.repeat(47));
  console.log('✅ AGENT API TEST COMPLETE!');
  console.log('═'.repeat(47));
  console.log('\n💰 YOUR REVENUE:');
  console.log('   ├─ Subscription: $49/mo (Pro tier)');
  console.log('   └─ Performance Fees: $' + portfolio.totalFeesPaid.toFixed(4));
}

testAgent().catch(err => {
  console.error('\n❌ Error:', err.message);
  process.exit(1);
});