import test from 'node:test';
import assert from 'node:assert/strict';
process.env.MONGODB_URI ||= 'mongodb://localhost/test';
process.env.FRONTEND_ORIGIN ||= 'http://localhost:5173';
process.env.GROQ_API_KEY = 'synthetic-test-key';
const { groqChat } = await import('../dist/services/groq.js');

test('Groq attaches factuality instructions, JSON mode and server authorization', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(options.headers.Authorization, 'Bearer synthetic-test-key');
    const body = JSON.parse(options.body);
    assert.equal(body.model, 'openai/gpt-oss-120b');
    assert.equal(body.reasoning_effort, 'high');
    assert.equal(body.response_format.type, 'json_object');
    assert.match(body.messages[0].content, /Never invent/);
    assert.ok(body.max_completion_tokens >= 4096);
    return new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: '{"ok":true}' } }] }));
  };
  try { assert.equal(await groqChat([{role:'user',content:'Synthetic data'}], { json:true }), '{"ok":true}'); }
  finally { globalThis.fetch = original; }
});

test('Groq rejects truncation, empty responses and sanitizes provider errors', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response(JSON.stringify({ choices: [{ finish_reason:'length', message:{content:'partial'} }] }));
    await assert.rejects(groqChat([]), /incomplete/);
    globalThis.fetch = async () => new Response(JSON.stringify({ choices: [{ finish_reason:'stop', message:{content:' '} }] }));
    await assert.rejects(groqChat([]), /empty/);
    globalThis.fetch = async () => new Response('secret upstream details', {status:429});
    await assert.rejects(groqChat([]), {message:'Groq request failed (429)'});
  } finally { globalThis.fetch = original; }
});
