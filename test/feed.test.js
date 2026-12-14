import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import vm from 'node:vm';

function setup(apiKey, failCount = 0, aliases = false) {
  const cache = new Map(),
    calls = [];
  const storage = {
    getItem: async (key) => cache.get(key),
    setItem: async (key, value) => cache.set(key, value),
  };
  const files = {};
  const channelID = (c,i) => c.channelId || 'UC'+String(i).padStart(22,'0');
  async function fetch(url) {
    calls.push(url);
    const u = new URL(url);
    const handle = u.searchParams.get('forHandle');
    const index = handle
      ? files.channels.CHANNELS.findIndex((c) => c.handle === handle || c.alias === handle)
      : files.channels.CHANNELS.findIndex(
          (c,i) => channelID(c,i).slice(2) === u.searchParams.get('playlistId').slice(2),
        );
    if (index < failCount) return { ok: false, status: 403 };
    const channel = files.channels.CHANNELS[index];
    if (aliases && handle === channel.handle && channel.alias)
      return { ok: true, json: async () => ({}) };
    const pinned = channelID(channel,index);
    const key = pinned.slice(2);
    const items = handle
      ? [{ id: pinned, contentDetails: { relatedPlaylists: { uploads: 'UU' + key } } }]
      : Array.from({ length: 5 }, (_, i) => ({
          snippet: {
            title: 'Example',
            description: '01:23 Example',
            resourceId: { videoId: key.slice(-10) + i },
            videoOwnerChannelId: 'UC' + key,
          },
        }));
    return { ok: true, json: async () => ({ items }) };
  }
  function read(file) {
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const exports = {};
    vm.runInNewContext(code, {
      exports,
      process: { env: { EXPO_PUBLIC_YOUTUBE_API_KEY: apiKey } },
      fetch,
      setTimeout,
      clearTimeout,
      AbortController,
      require: (id) => (id.includes('async-storage') ? { default: storage } : files.channels),
    });
    return exports;
  }
  files.channels = read('src/config/channelsWhitelist.ts');
  const service = read('src/services/youtubeFeedService.ts');
  return { service, cache, calls, channels: files.channels.CHANNELS };
}
test('40 unique handles and 9 fallback clips', async () => {
  const { channels, service, calls } = setup('');
  assert.equal(new Set(channels.map((c) => c.handle)).size, 40);
  const { items } = await service.getFeed();
  assert.equal(new Set(items.map((v) => v.videoId)).size, 9);
  for (const category of ['official', 'stories', 'growth'])
    assert.equal(items.filter((v) => v.category === category).length, {official:3,stories:2,growth:4}[category]);
  assert.equal(calls.length, 0);
});
test('time codes and default 50 seconds', () => {
  const { segment } = setup('').service;
  for (const [description, start] of [
    ['01:02:03 Intro', 3723],
    ['Start 3:09', 189],
    ['No chapter', 30],
    ['00:00', 0],
  ]) {
    assert.equal(segment(description).start, start);
    assert.equal(segment(description).end, start + 50);
  }
});
test('one failed channel does not interrupt other channels', async () => {
  const { service } = setup('mock', 1);
  assert.equal((await service.getFeed()).items.length, 195);
});
test('quota fallback', async () => {
  const { service } = setup('mock', 40);
  assert.equal((await service.getFeed()).items.length, 9);
});
test('24 hour cache and persistent uploads IDs', async () => {
  const { service, calls, cache } = setup('mock');
  const [feed] = await Promise.all([service.getFeed(), service.getFeed()]);
  assert.equal(feed.items.length, 200);
  assert.equal(calls.length, 80);
  await service.getFeed();
  assert.equal(calls.length, 80);
  const key = 'vaqti.yt.feed.4';
  cache.set(key, JSON.stringify({ ...feed, time: Date.now() - 86400001 }));
  await service.getFeed();
  assert.equal(calls.length, 120);
});
test('invalid playlist and malformed ranges are never trusted', async () => {
  const { cache, channels, service, calls } = setup('mock');
  cache.set('vaqti.uploads.' + channels[0].handle, 'broken');
  cache.set(
    'vaqti.yt.feed.4',
    JSON.stringify({
      time: Date.now(),
      items: [{ ...channels[0], videoId: 'abcdefghijk', start: -1, end: 100, title: 'X' }],
    }),
  );
  const feed = await service.getFeed();
  assert.equal(feed.items.length, 200);
  assert.equal(calls.length, 80);
  assert.ok(feed.items.every((v) => v.end - v.start === 50));
  await service.getFeed(true);
  assert.equal(calls.length, 120);
});
test('missing handles use only their confirmed aliases and then the cached playlists', async () => {
  const { service, calls } = setup('mock', 0, true);
  const a = await service.getFeed();
  assert.equal(a.items.length, 200);
  assert.equal(calls.length, 82);
  assert.equal(
    calls.filter(
      (url) => url.includes('forHandle=%40msvr_uz') || url.includes('forHandle=%40asoschilar'),
    ).length,
    2,
  );
  await service.getFeed(true);
  assert.equal(calls.length, 122);
});
test('fallback clips are from nine distinct allowlisted accounts', async () => {
  const { channels, service } = setup('');
  const { items } = await service.getFeed();
  assert.equal(new Set(items.map((v) => v.handle)).size, 9);
  for (const item of items) {
    assert.ok(channels.some((c) => c.handle === item.handle && c.category === item.category));
    assert.match(item.videoId, /^[A-Za-z0-9_-]{11}$/);
    assert.equal(item.end - item.start, 50);
  }
});
