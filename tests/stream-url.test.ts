import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { playerUrl } from '../src/lib/streamUrl.ts';

describe('playerUrl iframe allowlist', () => {
  it('allows HTTPS YouTube embeds unchanged', () => {
    const yt = 'https://www.youtube.com/embed/abc123';
    const ytNc = 'https://www.youtube-nocookie.com/embed/abc123';
    assert.equal(playerUrl(yt, 'sports.manacommunity.com'), yt);
    assert.equal(playerUrl(ytNc, 'sports.manacommunity.com'), ytNc);
  });

  it('appends Twitch parent host parameter for allowed HTTPS Twitch embeds', () => {
    const out = playerUrl('https://player.twitch.tv/?channel=manasports', 'sports.manacommunity.com');
    assert.ok(out);
    const parsed = new URL(out);
    assert.equal(parsed.hostname, 'player.twitch.tv');
    assert.equal(parsed.searchParams.get('parent'), 'sports.manacommunity.com');
  });

  it('rejects HTTP, javascript:, spoofed hosts, and malformed URLs', () => {
    assert.equal(playerUrl('http://www.youtube.com/embed/abc123', 'sports.manacommunity.com'), null);
    assert.equal(playerUrl('javascript:alert(1)', 'sports.manacommunity.com'), null);
    assert.equal(playerUrl('https://www.youtube.com.evil.example/embed/abc123', 'sports.manacommunity.com'), null);
    assert.equal(playerUrl('https://evil-player.twitch.tv/?channel=x', 'sports.manacommunity.com'), null);
    assert.equal(playerUrl('not a url', 'sports.manacommunity.com'), null);
  });
});
