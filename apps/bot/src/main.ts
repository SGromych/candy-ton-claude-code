// 90s Match Bot — Telegram bot entry point.
// Commands: /start, /play, /leaderboard, /help

import { Bot, InlineKeyboard } from 'grammy';
import { env } from './config/env.js';
import { fetchGlobalLeaderboard, formatLeaderboard } from './services/leaderboard.js';

const bot = new Bot(env.botToken);

// ---------------------------------------------------------------------------
// Inline keyboard with Mini App button
// ---------------------------------------------------------------------------

function playKeyboard(): InlineKeyboard {
  // webApp button requires a valid HTTPS URL; fall back to a regular URL button
  // until the Mini App is deployed.
  return new InlineKeyboard().url('🎮 Play 90s Match', env.miniAppUrl);
}

// ---------------------------------------------------------------------------
// /start — Welcome message + play button
// ---------------------------------------------------------------------------

bot.command('start', async (ctx) => {
  await ctx.reply(
    '👾 <b>Welcome to 90s Match!</b>\n\n'
    + 'A retro match-3 puzzle game right inside Telegram.\n'
    + 'Swap tiles, chain combos, and climb the leaderboard!\n\n'
    + 'Tap the button below to play 👇',
    { parse_mode: 'HTML', reply_markup: playKeyboard() },
  );
});

// ---------------------------------------------------------------------------
// /play — Quick launch button
// ---------------------------------------------------------------------------

bot.command('play', async (ctx) => {
  await ctx.reply('Ready? Tap to play! 🕹', {
    reply_markup: playKeyboard(),
  });
});

// ---------------------------------------------------------------------------
// /leaderboard — Show top players as text
// ---------------------------------------------------------------------------

bot.command('leaderboard', async (ctx) => {
  try {
    const data = await fetchGlobalLeaderboard(10);
    const text = formatLeaderboard(data);
    await ctx.reply(text, { parse_mode: 'HTML' });
  } catch (err) {
    console.error('[Bot] Leaderboard fetch failed:', err);
    await ctx.reply('⚠️ Could not load leaderboard. Try again later.');
  }
});

// ---------------------------------------------------------------------------
// /help — List available commands
// ---------------------------------------------------------------------------

bot.command('help', async (ctx) => {
  await ctx.reply(
    '📖 <b>90s Match — Commands</b>\n\n'
    + '/start — Welcome & play button\n'
    + '/play — Launch the game\n'
    + '/leaderboard — Top 10 players\n'
    + '/help — This message',
    { parse_mode: 'HTML' },
  );
});

// ---------------------------------------------------------------------------
// Error handler
// ---------------------------------------------------------------------------

bot.catch((err) => {
  console.error('[Bot] Unhandled error:', err);
});

// ---------------------------------------------------------------------------
// Start polling
// ---------------------------------------------------------------------------

void bot.start();

console.log('[Bot] 90s Match bot started');
