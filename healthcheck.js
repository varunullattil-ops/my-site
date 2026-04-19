require('dotenv').config();
const fetch = require('node-fetch');

async function check(name, fn) {
  process.stdout.write(`  ${name}... `);
  try {
    const result = await fn();
    console.log(`OK — ${result}`);
    return true;
  } catch (e) {
    console.log(`FAIL — ${e.message}`);
    return false;
  }
}

(async () => {
  console.log('\nTribeTable Health Check\n' + '─'.repeat(40));

  // 1. OpenRouter
  await check('OpenRouter (OPENROUTER_API_KEY)', async () => {
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) throw new Error('OPENROUTER_API_KEY not set');
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'anthropic/claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'Reply with just the word PONG' }],
        max_tokens: 10,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error('Empty response');
    return `model replied: "${reply}"`;
  });

  // 2. Resend
  await check('Resend     (RESEND_API_KEY)    ', async () => {
    const key = process.env.RESEND_API_KEY;
    if (!key) throw new Error('RESEND_API_KEY not set');
    const res = await fetch('https://api.resend.com/domains', {
      headers: { 'Authorization': `Bearer ${key}` },
    });
    if (res.status === 401) throw new Error('Invalid API key (401)');
    if (res.status === 403) throw new Error('Forbidden (403)');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return `authenticated`;
  });

  // 3. Telegram
  await check('Telegram   (BOT_TOKEN + USER_ID)', async () => {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_USER_ID;
    if (!token) throw new Error('TELEGRAM_BOT_TOKEN not set');
    if (!chatId) throw new Error('TELEGRAM_USER_ID not set');
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: '✅ TribeTable health check — Telegram is working.' }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.description || `error_code ${data.error_code}`);
    return `message sent to chat ${chatId}`;
  });

  console.log('─'.repeat(40) + '\n');
})();
