import { Keypair } from '@solana/web3.js';
import { Telegraf } from 'telegraf';
import * as dotenv from 'dotenv';

dotenv.config();

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN!);

const state = {
  wallet: null as Keypair | null,
  strategy: 'shark' as 'shark' | 'wolf' | 'grid',
  trading: false,
};

bot.command('start', (ctx) => {
  ctx.reply(`AutoYield Agent — DeFi autopilot.
Commands:
/balance — Check balances
/yield — Check USDC+ yield
/position — Check perp positions
/long <size> — Open long position
/short <size> — Open short position
/close — Close position
/strategy <shark|wolf|grid> — Set strategy
/start — Resume trading
/stop — Pause trading
/status — Full status`);
});

bot.command('balance', async (ctx) => {
  ctx.reply('Fetching balances...');
  // await reflect.getReflectBalances()
  ctx.reply('Balance check placeholder');
});

bot.command('yield', async (ctx) => {
  ctx.reply('USDC+ yield status...');
});

bot.command('position', async (ctx) => {
  ctx.reply('Checking positions...');
});

bot.command('long', (ctx) => {
  const args = ctx.message.text.split(' ');
  const size = parseFloat(args[1] || '0');
  if (!size) {
    ctx.reply('Usage: /long <size_in_SOL>');
    return;
  }
  ctx.reply(`Opening LONG ${size} SOL @ ${state.strategy} strategy...`);
});

bot.command('short', (ctx) => {
  const args = ctx.message.text.split(' ');
  const size = parseFloat(args[1] || '0');
  if (!size) {
    ctx.reply('Usage: /short <size_in_SOL>');
    return;
  }
  ctx.reply(`Opening SHORT ${size} SOL @ ${state.strategy} strategy...`);
});

bot.command('close', (ctx) => {
  ctx.reply('Closing position...');
});

bot.command('strategy', (ctx) => {
  const args = ctx.message.text.split(' ');
  const s = args[1]?.toLowerCase();
  if (!['shark', 'wolf', 'grid'].includes(s!)) {
    ctx.reply('Usage: /strategy <shark|wolf|grid>');
    return;
  }
  state.strategy = s as any;
  ctx.reply(`Strategy set to: ${s}`);
});

bot.command('start', (ctx) => {
  state.trading = true;
  ctx.reply('Trading resumed');
});

bot.command('stop', (ctx) => {
  state.trading = false;
  ctx.reply('Trading paused');
});

bot.command('status', async (ctx) => {
  ctx.reply(`AutoYield Agent Status:
Strategy: ${state.strategy}
Trading: ${state.trading ? 'ACTIVE' : 'PAUSED'}
Model: ClawRouter (USDC/x402)`);
});

bot.launch();
console.log('[TELEGRAM] Bot started');

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
