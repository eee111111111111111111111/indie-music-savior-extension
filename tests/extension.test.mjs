import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { discover, normalizeState, toggleFavorite } from '../extension/core.mjs';
import { isRecommendedCatalogSong, mergeCatalog, spotifyDestination, spotifyEvidence } from '../extension/catalog-links.mjs';
import { parseIntent, fitsIntent } from '../extension/intent.mjs';
import { curatePlaylist, replacementTrack } from '../extension/playlist.mjs';
import { readState } from '../extension/storage.mjs';
import { songLinks } from '../extension/song-links.mjs';
const legacySongs = JSON.parse(await readFile(new URL('../docs/data/songs.json', import.meta.url)));
const songs = mergeCatalog(legacySongs);

test('否定詞不會被當成正向偏好，單曲、歌單與替換都遵守同一限制', () => {
  const mood = '深夜想放鬆，不要聽起來太吵，也不要搖滾或鼓聲';
  const intent = parseIntent(mood);
  assert.deepEqual(intent.exclusions.map(rule => rule.label), ['高能量', '搖滾', '鼓']);
  assert.deepEqual(intent.preferences.moods, ['relaxed']);
  assert.deepEqual(intent.preferences.scenes, ['night']);
  assert.deepEqual(intent.preferences.genres, []);
  assert.equal(intent.preferences.energy, 'low');
  const state = normalizeState(null, songs);
  assert.ok(fitsIntent(discover(songs, state, mood).song, intent));
  const anchorId = songs.find(song => !fitsIntent(song, intent)).id;
  const draft = { mood, anchorId, count: 8, flow: 'rise' };
  draft.trackIds = curatePlaylist(songs, draft, []);
  assert.ok(draft.trackIds.length > 0);
  assert.ok(draft.trackIds.every(id => fitsIntent(songs.find(song => song.id === id), intent)));
  const replacement = replacementTrack(songs, draft, 0, []);
  if (replacement) assert.ok(fitsIntent(replacement, intent));
  const blocked = songs.filter(song => !fitsIntent(song, intent));
  assert.equal(discover(blocked, normalizeState(null, blocked), mood).noMatch, true);
  assert.deepEqual(curatePlaylist(blocked, draft, []), []);
});

test('完整一輪不重複，耗盡後明確回報', () => {
  let state = normalizeState(null, songs);
  for (let i = 0; i < songs.filter(isRecommendedCatalogSong).length; i++) {
    const result = discover(songs, state, '深夜孤單搖滾', 'mood', () => .4);
    assert.ok(!state.seen.includes(result.song.id));
    state = { ...state, seen: [...state.seen, result.song.id], currentId: result.song.id };
  }
  assert.equal(discover(songs, state, '').exhausted, true);
});
test('收藏切換不重複，還原過濾未知 ID 與損壞資料', () => {
  let state = normalizeState({ favorites: [songs[0].id, songs[0].id, 'missing'], seen: 'bad' }, songs);
  assert.deepEqual(state.favorites, [songs[0].id]); assert.deepEqual(state.seen, []);
  state = toggleFavorite(state, songs[0].id); assert.deepEqual(state.favorites, []);
  state = toggleFavorite(state, songs[0].id);
  assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(state)), songs), state);
});
test('可用 Spotify 曲目直連，未驗證歌曲仍能以歌名和演出者搜尋', async () => {
  const direct = spotifyDestination(songs.find(song => song.id === 'S070'));
  assert.deepEqual(direct, { direct: true, url: 'https://open.spotify.com/track/7DkN63ZK2OmsoXUDiR1XDI' });
  const fallback = spotifyDestination({ id: 'unknown', artist: 'A & B', title: '曲 / ?' });
  assert.equal(fallback.direct, false);
  assert.equal(decodeURIComponent(new URL(fallback.url).pathname), '/search/A & B 曲 / ?');
  for (const [source, dest] of [['shared/recommender.mjs','extension/recommender.mjs'],['docs/data/songs.json','extension/data/songs.json'],['docs/song-links.mjs','extension/song-links.mjs']]) {
    assert.equal(await readFile(new URL('../'+source, import.meta.url),'utf8'), await readFile(new URL('../'+dest, import.meta.url),'utf8'));
  }
  const manifest = JSON.parse(await readFile(new URL('../extension/manifest.json', import.meta.url)));
  assert.deepEqual(manifest.permissions, ['sidePanel', 'storage']);
  assert.equal(manifest.host_permissions, undefined);
});

test('擴充曲庫仍從 v1 儲存區讀取舊歌單並保留歌名、曲序及收藏', async () => {
  const playlist = {
    id: 'old-playlist', name: '雨天歌單', mood: '下雨開車', flow: 'settle',
    anchorId: 'S070', trackIds: ['S070', 'S116', 'S017', 'S080']
  };
  const saved = { favorites: ['S099', 'S105'], heard: ['S070'], seen: ['S018'], currentId: 'S088', mood: '夜晚', playlists: [playlist] };
  const originalChrome = globalThis.chrome;
  try {
    globalThis.chrome = { storage: { local: { get: async key => key === 'indieSavior.v1' ? { [key]: saved } : {} } } };
    assert.deepEqual(normalizeState(await readState(), songs), saved);
  } finally {
    if (originalChrome === undefined) delete globalThis.chrome;
    else globalThis.chrome = originalChrome;
  }
  const tracksByTitle = new Map(songs.map(song => [song.title, song]));
  assert.equal(songLinks(tracksByTitle.get('菸癮')).streetVoice, 'https://streetvoice.com/whocares2016/songs/569295/');
  assert.equal(spotifyDestination(tracksByTitle.get('我愛你不用懷疑')).direct, true);
  assert.equal(songLinks({ streetvoice_url: 'https://streetvoice.com.example.org/artist/songs/123/' }).streetVoice, null);
});

test('通勤與運動匹配不同線索，非台灣推薦範圍的歌仍留在舊收藏', () => {
  const known = new Map(songs.map(song => [song.id, song]));
  const commute = curatePlaylist(songs, { mood: '通勤', flow: 'steady', count: 8 }, [], () => .5).map(id => known.get(id));
  const workout = curatePlaylist(songs, { mood: '運動', flow: 'steady', count: 8 }, [], () => .5).map(id => known.get(id));
  assert.equal(commute.filter(song => song.scene.includes('city') || song.scene.includes('walking')).length, 8);
  assert.equal(workout.filter(song => song.energy === 'high').length, 8);
  assert.notDeepEqual(commute.map(song => song.id), workout.map(song => song.id));
  const preferred = songs.filter(song => song.artist === '和平饭店');
  assert.equal(preferred.length, 3);
  const state = normalizeState({ favorites: [preferred[0].id] }, songs);
  assert.deepEqual(state.favorites, [preferred[0].id]);
  assert.equal(discover(preferred, state, '夜晚').exhausted, true);
  assert.deepEqual(curatePlaylist(preferred, { mood: '夜晚', anchorId: preferred[0].id, flow: 'steady', count: 8 }, []), []);
});

test('Spotify 收錄是新歌單、起點和換曲的必要條件，舊歌單保留待核對曲目', () => {
  const active = songs.filter(isRecommendedCatalogSong);
  assert.equal(active.length, 270);
  assert.equal(new Set(songs.map(song => song.id)).size, songs.length);
  for (const song of active) {
    const [location, title, artist] = spotifyEvidence(song);
    assert.match(location, /^https:\/\/open\.spotify\.com\/(track|album|artist|playlist)\/[A-Za-z0-9]{22}$/);
    assert.ok(title && artist);
    const selectedLink = spotifyDestination(song);
    if (!selectedLink.direct) assert.equal(decodeURIComponent(new URL(selectedLink.url).pathname), `/search/${artist} ${title}`);
  }
  const oldId = legacySongs.find(song => !isRecommendedCatalogSong(song)).id;
  const oldState = { playlists: [{ id: 'stored', name: '原本的歌單', trackIds: [oldId, 'S070'] }] };
  const restored = normalizeState(oldState, songs).playlists[0];
  assert.deepEqual(restored.trackIds, oldState.playlists[0].trackIds);
  const options = { mood: '深夜不要太吵', flow: 'steady', count: 8, anchorId: oldId };
  const trackIds = curatePlaylist(songs, options, [], () => .4);
  assert.equal(trackIds.length, 8);
  assert.ok(trackIds.every(id => active.some(song => song.id === id)));
  assert.ok(isRecommendedCatalogSong(replacementTrack(songs, { ...options, trackIds }, 0, [], () => .4)));
});
