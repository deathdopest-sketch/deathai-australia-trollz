'use strict';

/**
 * DeathAiAustralia v1 — entry point.
 * Run: node index.js
 */

const DeathAiBot = require('./src/DeathAiBot');

async function main() {
  const bot = new DeathAiBot();
  await bot.start();

  const shutdown = async (sig) => {
    console.log(`\n[DeathAi] Received ${sig} — shutting down gracefully...`);
    try { await bot.stop(); } catch (e) { console.error('Shutdown error:', e.message); }
    process.exit(0);
  };
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT',  () => shutdown('SIGINT'));
}

main().catch(err => {
  console.error('[DeathAiAustralia] Fatal startup error:', err);
  process.exit(1);
});
