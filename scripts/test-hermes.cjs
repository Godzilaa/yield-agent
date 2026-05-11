const http = require('http');

const API_URL = 'localhost';
const PORT = 3001;
const WALLET_ADDRESS = 'HermesTestWalletAddress123456789012345';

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

async function testHermes() {
  console.log('');
  console.log('  🐋 ╔══════════════════════════════════════════════╗ 🐋');
  console.log('  🐋 ║        H E R M E S   A G E N T   T E S T   ║ 🐋');
  console.log('  🐋 ╚══════════════════════════════════════════════╝ 🐋');
  console.log('');

  let apiKey;

  console.log('  [1] Authenticating...');
  try {
    const result = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { walletAddress: WALLET_ADDRESS }
    });
    apiKey = result.apiKey;
    console.log('  ✓ Authenticated');
  } catch (err) {
    console.log('  ⚠ User exists, logging in...');
    const result = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { walletAddress: WALLET_ADDRESS }
    });
    apiKey = result.apiKey.keyId;
    console.log('  ✓ Logged in');
  }

  console.log('\n  [2] Creating Hermes (Shark soul)...');
  const hermes = await apiRequest('/api/hermes/create', {
    method: 'POST',
    body: { 
      name: 'BloodFang',
      soulName: 'shark',
      personality: { verbose: true, humor: true, explainTrades: true }
    }
  }, apiKey);
  console.log('  ✓ Created: ' + hermes.hermes.name);
  console.log('  ✓ Soul: ' + hermes.hermes.archetype);
  const hermesId = hermes.hermes.id;

  console.log('\n  [3] Starting Hermes...');
  await apiRequest(`/api/hermes/${hermesId}/start`, { method: 'POST' }, apiKey);
  console.log('  ✓ Running');

  console.log('\n  [4] Chatting with Hermes...');
  console.log('');
  console.log('  ╭──────────────────────────────────────────────╮');
  console.log('  │ User: "How are you doing?"                    │');
  console.log('  ╰──────────────────────────────────────────────╯');
  let response = await apiRequest('/api/hermes/chat', {
    method: 'POST',
    body: { hermesId, message: 'How are you doing?' }
  }, apiKey);
  console.log('');
  console.log('  ╭──────────────────────────────────────────────╮');
  console.log('  │ Hermes: ' + response.response.split('\n')[0].slice(0, 45) + '...');
  console.log('  ╰──────────────────────────────────────────────╯');

  console.log('\n  [5] Getting market advice...');
  console.log('');
  console.log('  ╭──────────────────────────────────────────────╮');
  console.log('  │ User: "What do you think about SOL right now?" │');
  console.log('  ╰──────────────────────────────────────────────╯');
  response = await apiRequest('/api/hermes/chat', {
    method: 'POST',
    body: { hermesId, message: 'What do you think about SOL right now?' }
  }, apiKey);
  console.log('');
  console.log('  ╭──────────────────────────────────────────────╮');
  console.log('  │ Hermes: ' + response.response.split('\n')[0].slice(0, 45));
  console.log('  ╰──────────────────────────────────────────────╯');

  console.log('\n  [6] Asking for a trade...');
  console.log('');
  console.log('  ╭──────────────────────────────────────────────╮');
  console.log('  │ User: "Long 2 SOL 3x"                         │');
  console.log('  ╰──────────────────────────────────────────────╯');
  const think = await apiRequest('/api/hermes/think', {
    method: 'POST',
    body: { hermesId, prompt: 'Long 2 SOL 3x' }
  }, apiKey);
  console.log('');
  console.log('  ╭──────────────────────────────────────────────╮');
  console.log('  │ Hermes: ' + think.response.split('\n')[0].slice(0, 45));
  console.log('  ╰──────────────────────────────────────────────╯');
  console.log('');
  console.log('  Thoughts:');
  think.thoughts.forEach(t => {
    console.log('    [' + t.phase.toUpperCase() + '] ' + t.thought.slice(0, 50) + '...');
  });

  console.log('\n  [7] Checking positions...');
  response = await apiRequest('/api/hermes/chat', {
    method: 'POST',
    body: { hermesId, message: 'Check my positions' }
  }, apiKey);
  console.log('  ' + response.response.split('\n')[0]);

  console.log('\n  [8] Changing soul to Wolf...');
  const soulChange = await apiRequest(`/api/hermes/${hermesId}/soul`, {
    method: 'POST',
    body: { soulName: 'wolf' }
  }, apiKey);
  console.log('  ✓ Soul changed to: ' + soulChange.soul);
  console.log('  ✓ Archetype: ' + soulChange.soulData.archetype);

  console.log('\n  [9] Wolf-mode advice...');
  console.log('');
  console.log('  ╭──────────────────────────────────────────────╮');
  console.log('  │ User: "What should I do?"                      │');
  console.log('  ╰──────────────────────────────────────────────╯');
  response = await apiRequest('/api/hermes/chat', {
    method: 'POST',
    body: { hermesId, message: 'What should I do?' }
  }, apiKey);
  console.log('');
  console.log('  ╭──────────────────────────────────────────────╮');
  console.log('  │ Hermes: ' + response.response.split('\n')[0].slice(0, 45));
  console.log('  ╰──────────────────────────────────────────────╯');

  console.log('\n  [10] Stopping Hermes...');
  await apiRequest(`/api/hermes/${hermesId}/stop`, { method: 'POST' }, apiKey);
  console.log('  ✓ Stopped');

  console.log('\n  [11] Listing all Hermeses...');
  const list = await apiRequest('/api/hermes/list', {}, apiKey);
  console.log('  ✓ Total Hermeses: ' + list.hermes.length);

  console.log('\n');
  console.log('  ════════════════════════════════════════════════════');
  console.log('  ✅ H E R M E S   T E S T   C O M P L E T E D !');
  console.log('  ════════════════════════════════════════════════════');
  console.log('');
  console.log('  💰 REVENUE STREAMS:');
  console.log('     ├─ Subscription: $49/mo (Pro tier)');
  console.log('     ├─ Performance Fee: 10% on profitable trades');
  console.log('     └─ Hermes API: Chat & trade execution');
  console.log('');
  console.log('  🤖 AGENT CAPABILITIES:');
  console.log('     ├─ Natural language trading interface');
  console.log('     ├─ Personality-driven responses');
  console.log('     ├─ OODA-style thinking (Observe-Orient-Decide-Act)');
  console.log('     ├─ Soul system (Shark/Wolf/Grid)');
  console.log('     └─ 10% performance fee on wins');
  console.log('');
}

testHermes().catch(err => {
  console.error('\n  ❌ Error:', err.message);
  process.exit(1);
});