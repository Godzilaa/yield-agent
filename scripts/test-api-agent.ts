import express from 'express';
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

async function testFlow() {
  console.log('[TEST] Starting API flow test...\n');

  let apiKey: string;

  console.log('[1] Register user...');
  try {
    const { user, apiKey: key } = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ walletAddress: WALLET_ADDRESS })
    });
    console.log('  ✓ Registered:', user.id);
    console.log('  ✓ API Key:', key.slice(0, 20) + '...');
    apiKey = key;
  } catch (err: any) {
    if (err.message === 'User already exists') {
      console.log('  → User exists, logging in...');
      const { apiKey: key } = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ walletAddress: WALLET_ADDRESS })
      });
      console.log('  ✓ Logged in');
      apiKey = key;
    } else throw err;
  }

  console.log('\n[2] Execute long position (shark strategy, 3x leverage)...');
  const trade = await apiRequest('/api/trades/execute', {
    method: 'POST',
    body: JSON.stringify({ strategy: 'shark', size: 1.5, leverage: 3, direction: 'long' })
  }, apiKey);
  console.log('  ✓ Position ID:', trade.positionId);
  console.log('  ✓ Entry Price:', trade.entryPrice.toFixed(2));
  const positionId1 = trade.positionId;

  console.log('\n[3] Check open positions...');
  const { positions } = await apiRequest('/api/trades/positions', {}, apiKey);
  console.log('  ✓ Open positions:', positions.length);
  positions.forEach((p: any) => {
    console.log(`    - ${p.direction.toUpperCase()} ${p.size} SOL @ ${p.leverage}x (${p.strategy})`);
  });

  console.log('\n[4] Get portfolio...');
  const portfolio = await apiRequest('/api/portfolio', {}, apiKey);
  console.log('  ✓ Wallet:', portfolio.walletAddress.slice(0, 10) + '...');
  console.log('  ✓ Total Value:', portfolio.totalValue.toFixed(2), 'USDC');
  console.log('  ✓ USDC:', portfolio.usdcBalance.toFixed(2));
  console.log('  ✓ USDC+:', portfolio.usdcPlusBalance.toFixed(2));
  console.log('  ✓ Fees Paid:', portfolio.totalFeesPaid.toFixed(4), 'USDC');

  console.log('\n[5] Execute short position (wolf strategy, 2x leverage)...');
  const trade2 = await apiRequest('/api/trades/execute', {
    method: 'POST',
    body: JSON.stringify({ strategy: 'wolf', size: 2.0, leverage: 2, direction: 'short' })
  }, apiKey);
  console.log('  ✓ Position ID:', trade2.positionId);
  const positionId2 = trade2.positionId;

  console.log('\n[6] Close first position (triggers 10% fee on profit)...');
  const close1 = await apiRequest('/api/trades/close', {
    method: 'POST',
    body: JSON.stringify({ positionId: positionId1 })
  }, apiKey);
  console.log('  ✓ Fee Charged:', close1.feeCharged?.toFixed(4) || 0, 'USDC');
  console.log('  ✓ Net PnL:', close1.netPnl?.toFixed(4) || 0, 'USDC');

  console.log('\n[7] Verify fee was collected...');
  const updatedPortfolio = await apiRequest('/api/portfolio', {}, apiKey);
  console.log('  ✓ Total Fees Paid:', updatedPortfolio.totalFeesPaid.toFixed(4), 'USDC');

  console.log('\n[8] Get trade history...');
  const { history } = await apiRequest('/api/trades/history', {}, apiKey);
  console.log('  ✓ Total trades:', history.length);
  console.log('  ✓ Closed:', history.filter((p: any) => p.status === 'closed').length);
  console.log('  ✓ Open:', history.filter((p: any) => p.status === 'open').length);

  console.log('\n' + '='.repeat(50));
  console.log('✅ API TEST COMPLETE!');
  console.log('='.repeat(50));
  console.log('\n💰 YOUR EARNINGS:');
  console.log('   Fees collected:', updatedPortfolio.totalFeesPaid.toFixed(4), 'USDC');
  console.log('   From position:', positionId1);
  console.log('\n📊 Position Summary:');
  history.forEach((p: any) => {
    const pnl = p.realizedPnl?.toFixed(2) || 'N/A';
    const fee = p.feeCharged?.toFixed(4) || '0';
    console.log(`   ${p.status.toUpperCase()} | ${p.direction} ${p.size} SOL | PnL: $${pnl} | Fee: $${fee}`);
  });
}

testFlow().catch(console.error);