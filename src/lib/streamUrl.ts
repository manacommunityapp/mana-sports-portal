const PLAYER_HOSTS = ['www.youtube.com', 'www.youtube-nocookie.com', 'player.twitch.tv'];

/** Address for the player frame, or null for a site the portal does not frame. Twitch must be told who frames it. */
export function playerUrl(embedUrl: string, siteHost: string): string | null {
  try {
    const url = new URL(embedUrl);
    if (url.protocol !== 'https:' || !PLAYER_HOSTS.includes(url.hostname)) return null;
    if (url.hostname === 'player.twitch.tv') url.searchParams.set('parent', siteHost);
    return url.toString();
  } catch {
    return null;
  }
}
