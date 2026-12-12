import { mkdir, copyFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
await mkdir(new URL('extension/data/', root), { recursive: true });
await copyFile(new URL('docs/data/songs.json', root), new URL('extension/data/songs.json', root));
await copyFile(new URL('shared/recommender.mjs', root), new URL('extension/recommender.mjs', root));
await copyFile(new URL('docs/song-links.mjs', root), new URL('extension/song-links.mjs', root));
await copyFile(new URL('shared/curation.mjs', root), new URL('extension/curation.mjs', root));
console.log('Extension assets built from shared recommender and catalog.');
