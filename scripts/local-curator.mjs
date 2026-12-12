import { createServer } from 'node:http';
import worker from '../worker/extension.mjs';
import { curationPath } from '../shared/curation.mjs';

const host = '127.0.0.1';
const port = 8787;
const address = `http://${host}:${port}`;

if (!process.env.GROQ_API_KEY?.trim()) {
  console.error('請在 .dev.vars 設定 GROQ_API_KEY，再啟動本機策展後端。');
  process.exit(1);
}

function perMinute(max) {
  let currentMinute = -1;
  let count = 0;
  return { async limit() {
    const minute = Math.floor(Date.now() / 60_000);
    if (minute !== currentMinute) { currentMinute = minute; count = 0; }
    return { success: ++count <= max };
  } };
}

const env = {
  AI_PROVIDER: 'groq',
  GROQ_API_KEY: process.env.GROQ_API_KEY.trim(),
  ENABLE_EXTENSION_CURATOR: 'true',
  CURATION_IP_LIMITER: perMinute(4),
  CURATION_GLOBAL_LIMITER: perMinute(12)
};

function sendError(response, status, error) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify({ error }));
}

const server = createServer(async (incoming, outgoing) => {
  if (incoming.url !== curationPath || incoming.headers.host !== `${host}:${port}`) {
    sendError(outgoing, 404, '此路徑不存在。');
    return;
  }
  try {
    const { method, headers } = incoming;
    let body;
    if (method === 'POST') {
      const chunks = [];
      let size = 0;
      for await (const chunk of incoming.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > 4096) {
          incoming.resume();
          sendError(outgoing, 413, '請求過長。');
          return;
        }
        chunks.push(chunk);
      }
      body = Buffer.concat(chunks);
    }
    const result = await worker.fetch(new Request(address + curationPath, { method, headers, body }), env);
    outgoing.writeHead(result.status, Object.fromEntries(result.headers));
    outgoing.end(await result.text());
  } catch {
    if (!outgoing.headersSent) sendError(outgoing, 500, '本機策展服務暫時無法使用。');
    else outgoing.end();
  }
});
server.requestTimeout = 10_000;
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? '連接埠 8787 已被占用。' : '無法啟動本機策展後端。');
  process.exitCode = 1;
});
server.listen(port, host, () => console.log(`AI 策展後端已啟動 ${address}`));
