const KEY = 'indieSavior.v1';
export async function readState() {
  if (globalThis.chrome?.storage?.local) return (await chrome.storage.local.get(KEY))[KEY];
  return JSON.parse(localStorage.getItem(KEY) || 'null');
}
export async function writeState(value) {
  if (globalThis.chrome?.storage?.local) await chrome.storage.local.set({ [KEY]: value });
  else localStorage.setItem(KEY, JSON.stringify(value));
}
