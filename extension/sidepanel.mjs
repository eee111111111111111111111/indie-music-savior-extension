import { normalizeState, discover, toggleFavorite, describeMatch, tagLabels } from './core.mjs';
import { isRecommendedCatalogSong, mergeCatalog, spotifyDestination, spotifyEvidence } from './catalog-links.mjs';
import { songLinks } from './song-links.mjs';
import { readState, writeState } from './storage.mjs';
import { curatePlaylist, replacementTrack, flows, lengths } from './playlist.mjs';
import { describeExclusions, parseIntent } from './intent.mjs';
import { curatorialNote, drawVisualCard } from './visual-card.mjs';
import { curationPositions, draftCurationInput, stages } from './curation.mjs';
import { providerLabels, requestCuration } from './ai-curation.mjs';

const $ = id => document.getElementById(id);
let songs = [], recommendedSongs = [], state, currentResult = null, busy = false;
let anchorId = null, draft = null;
let curationAttempt = null, curationPending = false;
let pendingDelete = null;
const tabs = ['explore', 'playlist', 'saved'];
const songById = id => songs.find(song => song.id === id);
const el = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
function setBusy(value) {
  busy = value;
  document.querySelectorAll('button').forEach(button => button.disabled = value || button.dataset.unavailable === 'true');
  $('export').disabled = value || !state?.favorites.length;
}
function showError(error) {
  console.error(error);
  $('error').textContent = error.message === 'state-changed'
    ? '其他視窗剛更新了資料，清單已重新載入。請重試。'
    : '無法完成操作。請重試；若問題持續，重新開啟側欄。';
  $('error').hidden = false;
}
async function run(action) {
  if (busy) return;
  setBusy(true); $('error').hidden = true;
  try { await action(); } catch (error) { showError(error); }
  finally { setBusy(false); }
}
async function commit(next) {
  const write = async () => {
    const latest = normalizeState(await readState(), songs);
    if (JSON.stringify(latest) !== JSON.stringify(state)) {
      state = latest;
      currentResult = null;
      render();
      throw new Error('state-changed');
    }
    await writeState(next);
    state = next;
  };
  if (navigator.locks) await navigator.locks.request('indie-savior-state', write);
  else await write();
}
function updateCounts() {
  $('saved-count').textContent = state.favorites.length;
  $('heard-count').textContent = state.heard.length;
  const explored = recommendedSongs.filter(song => state.seen.includes(song.id)).length;
  $('status').textContent = `這輪已探索 ${explored} / ${recommendedSongs.length} 首 · 收藏 ${state.favorites.length} 首`;
  $('export').disabled = !state.favorites.length;
}
function link(text, url) {
  const a = el('a', text); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a;
}
function spotifyLink(song) {
  const destination = spotifyDestination(song);
  return link(destination.direct ? '在 Spotify 開啟歌曲 ↗' : '到 Spotify 搜尋 ↗', destination.url);
}
function playbackLinks(song) {
  const source = songLinks(song);
  const links = [spotifyLink(song)];
  const evidence = spotifyEvidence(song);
  if (evidence && !spotifyDestination(song).direct) links.push(link('Spotify 收錄頁 ↗', evidence[0]));
  if (source.youtube) links.push(link('YouTube 聆聽 ↗', source.youtube));
  if (source.streetVoice) links.push(link('StreetVoice 聆聽 ↗', source.streetVoice));
  return links;
}
function button(text, action, label, unavailable = false) {
  const node = el('button', text);
  node.type = 'button';
  if (label) node.setAttribute('aria-label', label);
  node.disabled = unavailable;
  node.dataset.unavailable = String(unavailable);
  node.addEventListener('click', action);
  return node;
}
function card(song, saved = false) {
  const article = el('article', undefined, 'song-card');
  if (!saved) {
    const record = el('div', undefined, 'record'); record.setAttribute('aria-hidden', 'true');
    article.append(record);
  }
  const body = el('div', undefined, 'card-body');
  body.append(el('h2', song.title), el('p', song.artist, 'artist'));
  if (!isRecommendedCatalogSong(song)) body.append(el('p', '舊收藏 · Spotify 待核對', 'subtle'));
  const tags = el('div', undefined, 'tags');
  [...song.genre, ...song.mood.slice(0, 2)].forEach(tag => tags.append(el('span', tagLabels[tag] || tag, 'tag')));
  body.append(tags, el('p', song.note, 'note'));
  if (!saved && currentResult) {
    const filter = describeExclusions(currentResult.intent);
    body.append(el('p', [describeMatch(song, currentResult), filter].filter(Boolean).join(' '), 'reason'));
  }
  const links = el('div', undefined, 'links');
  links.append(...playbackLinks(song));
  body.append(links);
  const actions = el('div', undefined, 'card-actions');
  const favorite = el('button', state.favorites.includes(song.id) ? '移出待聽清單' : '＋ 加入待聽清單');
  favorite.type = 'button';
  favorite.addEventListener('click', () => run(async () => {
    await commit(toggleFavorite(state, song.id)); render();
  }));
  actions.append(favorite);
  if (!saved) {
    const next = el('button', '下一首 →'); next.type = 'button';
    next.addEventListener('click', () => find($('mood').value.trim() ? 'mood' : 'random')); actions.append(next);
    actions.append(button('這首聽過了', () => run(async () => {
      const nextState = { ...state, heard: [...new Set([...state.heard, song.id])] };
      await recommend($('mood').value.trim() ? 'mood' : 'random', nextState);
    })));
  }
  if (isRecommendedCatalogSong(song)) actions.append(button('用這首延伸歌單', () => {
    anchorId = song.id;
    $('playlist-mood').value = $('mood').value.trim();
    draft = null;
    updateAnchor();
    renderDraft();
    $('playlist-status').textContent = '';
    showTab('playlist');
    $('playlist-mood').focus();
  }));
  body.append(actions); article.append(body); return article;
}
function render() {
  updateCounts();
  const current = recommendedSongs.find(song => song.id === state.currentId);
  $('result').replaceChildren(...(current ? [card(current)] : [el('p', '還不知道要聽什麼？選一個情境，或直接隨機探索。', 'empty')]));
  const favorites = state.favorites.map(id => songs.find(song => song.id === id)).filter(Boolean);
  $('saved-list').replaceChildren(...(favorites.length ? favorites.map(song => card(song, true))
    : [el('p', '你的待聽清單還是空的。\n找到喜歡的歌，就先留在這裡。', 'empty')]));
  const heardRows = state.heard.map(id => {
    const song = songById(id);
    const row = el('div', undefined, 'collection-row');
    row.append(el('div', `${song.artist} — ${song.title}`), button('取消標記', () => run(async () => {
      await commit({ ...state, heard: state.heard.filter(value => value !== id) });
      $('exhausted').hidden = true;
      render();
    }), `取消標記 ${song.title}`));
    return row;
  });
  $('heard-list').replaceChildren(...(heardRows.length ? heardRows : [el('p', '沒有標記過的歌曲。', 'subtle')]));
  renderCollections();
}
function find(mode) {
  return run(() => recommend(mode));
}
async function recommend(mode, nextState = state) {
  const text = $('mood').value.trim();
  if (mode === 'mood' && !text) {
    $('status').textContent = '先輸入情境，或選擇隨機探索。';
    $('mood').focus();
    return;
  }
  const result = discover(songs, nextState, text, mode);
  if (result.noMatch) {
    await commit({ ...nextState, currentId: null, mood: text });
    currentResult = null;
    $('exhausted').hidden = false;
    render();
    $('status').textContent = `這輪還沒聽過的歌曲沒有符合這些條件。${describeExclusions(result.intent)}。可修改條件或重開一輪。`;
    return;
  }
  if (result.exhausted) {
    if (nextState !== state) {
      await commit({ ...nextState, currentId: null });
      currentResult = null;
      render();
    }
    const allHeard = recommendedSongs.every(song => nextState.heard.includes(song.id));
    $('exhausted').hidden = allHeard;
    $('status').textContent = allHeard ? '所有歌曲都已標記聽過。可在待聽頁取消標記。'
      : '這輪可探索的歌曲已用完。';
    return;
  }
  await commit({ ...nextState, currentId: result.song.id, seen: [...nextState.seen, result.song.id], mood: text });
  currentResult = result;
  $('exhausted').hidden = true;
  render();
}
$('mood-form').addEventListener('submit', event => { event.preventDefault(); find('mood'); });
$('random').addEventListener('click', () => find('random'));
document.querySelectorAll('[data-mood]').forEach(button => button.addEventListener('click', () => {
  $('mood').value = button.dataset.mood; $('mood').focus();
}));
function showTab(tab) {
  for (const name of tabs) {
    $(name + '-tab').setAttribute('aria-pressed', String(name === tab)); $(name + '-view').hidden = name !== tab;
  }
}
for (const tab of tabs) $(tab + '-tab').addEventListener('click', () => showTab(tab));
$('restart').addEventListener('click', () => run(async () => {
  await commit({ ...state, seen: [] }); $('exhausted').hidden = true; render();
}));
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = el('a');
  a.href = url;
  a.download = name.replace(/[<>:"/\\|?*]/g, '_');
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportTracks(name, ids) {
  const text = `歌荒救星 · ${name}\n\n` + ids.map((id, index) => {
    const song = songById(id);
    return `${index + 1}. ${song.artist} — ${song.title}\n${spotifyDestination(song).url}`;
  }).join('\n\n');
  downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), `歌荒救星_${name}.txt`);
}
$('export').addEventListener('click', () => exportTracks('待聽清單', state.favorites));

function updateAnchor() {
  const song = songById(anchorId);
  $('anchor-row').hidden = !song;
  $('anchor-name').textContent = song ? `以 ${song.artist}〈${song.title}〉為起點` : '';
}
function draftStatus(message) { $('playlist-status').textContent = message; }
function cardName() { return $('playlist-name').value.trim() || '情境歌單'; }
function curationKey() {
  return draft && JSON.stringify([$('curation-mode').value, draft.mood, draft.flow, draft.trackIds]);
}
function renderAiCuration() {
  if (curationAttempt?.key !== curationKey()) curationAttempt = null;
  const canGenerate = draft && draft.trackIds.length >= 3 && draft.trackIds.length <= 12;
  const trigger = $('generate-curation');
  trigger.dataset.unavailable = String(!canGenerate || curationPending);
  trigger.disabled = busy || trigger.dataset.unavailable === 'true';
  $('curation-mode').disabled = curationPending;
  const result = curationAttempt?.result;
  const list = $('curation-text');
  list.replaceChildren();
  list.hidden = !result;
  $('curation-status').textContent = !canGenerate ? '至少需要 3 首歌曲才能生成三段策展短文。'
    : curationAttempt?.status || '';
  if (!result) return;
  const labels = ['開場', '轉折', '收尾'];
  curationPositions(draft.trackIds.length).forEach((position, index) => {
    const song = songById(draft.trackIds[position - 1]);
    list.append(el('dt', `${labels[index]} · 第 ${position} 首〈${song.title}〉`),
      el('dd', result.text[stages[index]]));
  });
}
async function generateAiCuration() {
  if (!draft || curationPending) return;
  const input = draftCurationInput(draft, draft.trackIds.map(songById));
  if (!input) return;
  const mode = $('curation-mode').value;
  const attempt = { key: curationKey(), status: '正在生成策展短文…' };
  curationAttempt = attempt;
  curationPending = true;
  renderAiCuration();
  try {
    const result = await requestCuration(mode, input);
    attempt.result = result;
    attempt.status = `已由 ${providerLabels[result.provider]} 生成`;
  } catch (error) {
    attempt.status = error.message;
  } finally {
    curationPending = false;
    renderAiCuration();
  }
}
function updateVisualCard() {
  if (!draft || !$('visual-card').open) return;
  const tracks = draft.trackIds.map(songById);
  $('curatorial-note').textContent = `離線歌單摘要 · ${curatorialNote(tracks)}`;
  drawVisualCard($('cover-canvas'), cardName(), tracks);
}
function renderDraft() {
  renderAiCuration();
  $('playlist-draft').hidden = !draft;
  if (!draft) return;
  $('save-playlist').textContent = draft.id ? '更新歌單' : '儲存歌單';
  const list = $('playlist-tracks');
  list.replaceChildren(...draft.trackIds.map((id, index) => {
    const song = songById(id);
    const row = el('li');
    row.append(el('strong', `${song.artist} — ${song.title}`, 'track-name'));
    if (!isRecommendedCatalogSong(song)) row.append(el('span', '舊歌單曲目 · Spotify 待核對', 'subtle'));
    const actions = el('div', undefined, 'track-actions');
    actions.append(...playbackLinks(song),
      button('換歌', () => replaceTrack(index), `替換 ${song.title}`),
      button('↑', () => moveTrack(index, -1), `上移 ${song.title}`, index === 0),
      button('↓', () => moveTrack(index, 1), `下移 ${song.title}`, index === draft.trackIds.length - 1),
      button('移除', () => {
        draft.trackIds.splice(index, 1);
        renderDraft(); draftStatus(`已移除〈${song.title}〉。`);
      }, `移除 ${song.title}`, draft.trackIds.length === 1));
    row.append(actions);
    return row;
  }));
  updateVisualCard();
}
function moveTrack(index, offset) {
  const next = index + offset;
  const ids = draft.trackIds;
  [ids[next], ids[index]] = [ids[index], ids[next]];
  renderDraft();
  draftStatus(`〈${songById(ids[next]).title}〉已移到第 ${next + 1} 首。`);
  const buttons = $('playlist-tracks').children[next].querySelectorAll('button');
  const preferred = buttons[offset < 0 ? 1 : 2];
  (preferred.disabled ? buttons[0] : preferred).focus();
}
function replaceTrack(index) {
  const replacement = replacementTrack(songs, draft, index, state.heard);
  if (!replacement) { draftStatus('目前沒有其他可替換的歌曲。'); return; }
  draft.trackIds[index] = replacement.id;
  renderDraft();
  draftStatus(`第 ${index + 1} 首已替換成〈${replacement.title}〉。`);
  $('playlist-tracks').children[index].querySelector('button').focus();
}
function renderCollections() {
  const rows = state.playlists.map(playlist => {
    const row = el('div', undefined, 'collection-row');
    const info = el('div');
    info.append(el('strong', playlist.name, 'track-name'), el('span', `${playlist.trackIds.length} 首 · ${flows[playlist.flow]}`, 'subtle'));
    const actions = el('div', undefined, 'collection-actions');
    actions.append(button('打開', () => {
      draft = { ...playlist, trackIds: [...playlist.trackIds] };
      anchorId = draft.anchorId;
      $('playlist-mood').value = draft.mood;
      $('playlist-flow').value = draft.flow;
      $('playlist-count').value = String(lengths.find(count => count >= draft.trackIds.length) ?? 12);
      $('playlist-name').value = draft.name;
      updateAnchor(); renderDraft(); draftStatus(`已開啟「${playlist.name}」。`);
      $('visual-card-toggle').focus();
    }, `打開歌單 ${playlist.name}`), button('刪除', () => {
      pendingDelete = playlist.id;
      $('delete-name').textContent = playlist.name;
      const dialog = $('delete-dialog');
      dialog.returnValue = 'cancel';
      dialog.showModal();
    }, `刪除歌單 ${playlist.name}`));
    row.append(info, actions);
    return row;
  });
  $('playlist-collections').replaceChildren(...(rows.length ? rows : [el('p', '還沒有儲存的歌單。', 'subtle')]));
}
$('delete-dialog').addEventListener('close', event => {
  const id = pendingDelete;
  pendingDelete = null;
  if (!id || event.target.returnValue !== 'delete') return;
  run(async () => {
    await commit({ ...state, playlists: state.playlists.filter(list => list.id !== id) });
    if (draft?.id === id) { draft = null; renderDraft(); }
    renderCollections(); draftStatus('已刪除歌單。');
  });
});
$('clear-anchor').addEventListener('click', () => { anchorId = null; updateAnchor(); });
$('playlist-form').addEventListener('submit', event => {
  event.preventDefault();
  const options = {
    mood: $('playlist-mood').value.trim(),
    flow: $('playlist-flow').value,
    count: Number($('playlist-count').value),
    anchorId
  };
  const trackIds = curatePlaylist(songs, options, state.heard);
  const filter = describeExclusions(parseIntent(options.mood));
  if (!trackIds.length) { draftStatus(['目前沒有可選的歌曲。可調整情境或在待聽頁取消「已聽過」標記。', filter].filter(Boolean).join(' ')); return; }
  const seed = trackIds[0] === anchorId ? anchorId : null;
  draft = { ...options, anchorId: seed, trackIds, id: null };
  $('playlist-name').value = (seed ? `從〈${songById(seed).title}〉出發` : options.mood || '我的台灣獨立歌單').slice(0, 60);
  $('visual-card').open = false;
  renderDraft();
  const countNote = trackIds.length < options.count ? `目前可選 ${trackIds.length} 首，已全部加入。`
    : `已選出 ${trackIds.length} 首 · ${flows[options.flow]}。`;
  const seedNote = anchorId && !seed ? '起點歌曲不在此次可選曲目中。' : '';
  draftStatus([countNote, seedNote, filter].filter(Boolean).join(' '));
  $('visual-card-toggle').scrollIntoView({ block: 'start', behavior: 'instant' });
});
$('save-playlist').addEventListener('click', () => run(async () => {
  const name = $('playlist-name').value.trim();
  if (!name) { draftStatus('請輸入歌單名稱。'); $('playlist-name').focus(); return; }
  const { mood, flow, anchorId: seedId, trackIds } = draft;
  const item = { id: draft.id || crypto.randomUUID(), name, mood, flow, anchorId: seedId, trackIds: [...trackIds] };
  const playlists = [item, ...state.playlists.filter(list => list.id !== item.id)];
  await commit({ ...state, playlists });
  draft.id = item.id;
  renderCollections();
  $('save-playlist').textContent = '更新歌單';
  draftStatus(`已儲存「${name}」。`);
}));
$('export-playlist').addEventListener('click', () => {
  exportTracks(cardName(), draft.trackIds);
});
$('visual-card').addEventListener('toggle', updateVisualCard);
$('generate-curation').addEventListener('click', generateAiCuration);
$('curation-mode').addEventListener('change', renderAiCuration);
$('playlist-name').addEventListener('input', updateVisualCard);
$('download-cover').addEventListener('click', () => run(async () => {
  const name = cardName();
  updateVisualCard();
  const blob = await new Promise(resolve => $('cover-canvas').toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('無法輸出視覺卡');
  downloadBlob(blob, `歌荒救星_${name}.png`);
}));
async function init() {
  setBusy(true);
  try {
    const version = globalThis.chrome?.runtime?.getManifest?.().version;
    if (version) {
      $('app-version').textContent = `v${version}`;
      $('app-version').hidden = false;
    }
    const response = await fetch('./data/songs.json');
    if (!response.ok) throw new Error('曲庫讀取失敗');
    const legacySongs = await response.json();
    if (!Array.isArray(legacySongs) || !legacySongs.length) throw new Error('曲庫為空');
    songs = mergeCatalog(legacySongs);
    recommendedSongs = songs.filter(isRecommendedCatalogSong);
    state = normalizeState(await readState(), songs);
    $('mood').value = state.mood;
    $('catalog-count').textContent = `${recommendedSongs.length} 首可探索歌曲 · 已核對 Spotify 收錄`;
    render(); setBusy(false);
  } catch (error) {
    console.error(error);
    $('error').textContent = '無法讀取曲庫或收藏資料。請重新開啟側欄；若仍失敗，確認安裝資料夾含有 data/songs.json。';
    $('error').hidden = false; $('status').textContent = '載入失敗';
  }
}
init();
