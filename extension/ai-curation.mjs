import { curationPath, curationProtocol, normalizeCurationText } from './curation.mjs';

const servers = {
  cloud: {
    url: 'https://indie-music-savior-extension.a33024503.workers.dev',
    permission: 'https://indie-music-savior-extension.a33024503.workers.dev/*'
  },
  local: {
    url: 'http://127.0.0.1:8787',
    permission: 'http://127.0.0.1/*'
  }
};
export const providerLabels = { groq: 'Groq', openai: 'OpenAI' };

export async function requestCuration(mode, input, { permissions = chrome.permissions, fetcher = fetch } = {}) {
  const { url, permission } = servers[mode];
  const allowed = await permissions.request({ origins: [permission] });
  if (!allowed) throw new Error('未授予連線權限。重新點選生成即可再試。');
  let response;
  try {
    response = await fetcher(url + curationPath, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Indie-Curation': curationProtocol },
      body: JSON.stringify(input),
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(28_000)
    });
  } catch (error) {
    if (error?.name === 'TimeoutError') throw new Error('AI 策展超時，請稍後再試。');
    throw new Error(mode === 'local'
      ? '連不到本機策展後端，請確認服務已在 127.0.0.1:8787 啟動。'
      : '連不到雲端策展後端，請確認網路與服務部署狀態。');
  }
  if (response.status === 429) throw new Error('AI 策展用量暫時到達上限，約一分鐘後可重試。');
  if ([404, 503].includes(response.status)) throw new Error(mode === 'local'
    ? '本機策展服務尚未就緒，請確認後端已設定 Groq API 金鑰。'
    : '雲端 AI 策展尚未啟用或暫時無法使用。');
  if (!response.ok) throw new Error('AI 策展暫時無法生成，請稍後重試。');
  const result = await response.json().catch(() => null);
  const text = normalizeCurationText(result?.text);
  if (!result?.ok || result.source !== 'ai' || !Object.hasOwn(providerLabels, result.provider) || !text) {
    throw new Error('AI 回傳的策展短文不完整，請重試。');
  }
  return { text, provider: result.provider };
}
