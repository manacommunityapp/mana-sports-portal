import { useEffect, useState } from 'react';
import { Button, Card, CardContent, EmptyState, NotificationBanner, Spinner } from '@manacommunityapp/ui-kit';
import { createSportsPortalApi, type SportsPlayerProfile } from '@manacommunityapp/api-sdk';
import { api } from './lib/api';
import { initialsOf, SportsIcon, StatusPill } from './components/SportsUi';

const sports = createSportsPortalApi(api);

function resultTone(result: string): 'success' | 'error' | 'neutral' {
  const upper = result.toUpperCase();
  if (upper.includes('WIN') || upper.includes('WON')) return 'success';
  if (upper.includes('LOSS') || upper.includes('LOST')) return 'error';
  return 'neutral';
}

export default function PlayerProfilePage() {
  const [profile, setProfile] = useState<SportsPlayerProfile | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    sports
      .getMyPlayerProfile()
      .then((result) => {
        if (active) setProfile(result);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load player profile.');
      });
    return () => {
      active = false;
    };
  }, []);

  async function shareProfile() {
    if (!profile) return;
    const summary = `${profile.name} — ${profile.totalMatches} matches · ${profile.totalTrophies} trophies · Rating ${profile.communityRating}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${profile.name} — Mana Sports Profile`, text: summary, url: window.location.href });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(summary);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      /* user cancelled share sheet */
    }
  }

  if (error) return <NotificationBanner variant="error">{error}</NotificationBanner>;
  if (!profile) return <div className="grid min-h-40 place-items-center"><Spinner label="Loading player profile" /></div>;

  const earnedBadges = profile.badges.filter((badge) => badge.isEarned);
  const totalWins = profile.sportStats.reduce((sum, s) => sum + s.wins, 0);
  const winRate = profile.totalMatches > 0 ? Math.round((totalWins / profile.totalMatches) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Profile Identity Header */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5 pt-5">
          <div className="flex items-center gap-4">
            <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[#EAEDFF] text-lg font-bold text-[#004AC6] sm:h-16 sm:w-16">
              {initialsOf(profile.name)}
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-xl font-bold tracking-tight text-[var(--foreground)] sm:text-2xl">
                  {profile.name}
                </h1>
                <StatusPill tone="success">Active player</StatusPill>
              </div>
              <p className="text-xs text-[var(--muted-foreground)] sm:text-sm">
                {profile.sportStats.length
                  ? profile.sportStats.map((s) => s.sport).join(' · ')
                  : 'Community athlete'}{' '}
                · Rating {profile.communityRating}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => void shareProfile()}>
            <SportsIcon name="share" className="h-4 w-4" />
            {copied ? 'Summary copied' : 'Share profile'}
          </Button>
        </CardContent>
      </Card>

      {/* Three Clear Stat Cards */}
      <section aria-label="Player statistics summary" className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <Card>
          <CardContent className="space-y-1 p-3.5 pt-3.5 sm:p-5 sm:pt-5">
            <span className="text-xs font-semibold text-[var(--muted-foreground)]">Matches</span>
            <p className="sports-mono text-xl font-bold text-[var(--foreground)] sm:text-2xl">{profile.totalMatches}</p>
            <p className="hidden text-xs text-[#006247] sm:block">
              {totalWins} wins · {winRate}% win rate
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 p-3.5 pt-3.5 sm:p-5 sm:pt-5">
            <span className="text-xs font-semibold text-[var(--muted-foreground)]">Trophies</span>
            <p className="sports-mono text-xl font-bold text-[var(--foreground)] sm:text-2xl">{profile.totalTrophies}</p>
            <p className="hidden text-xs text-[var(--muted-foreground)] sm:block">Community honors</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1 p-3.5 pt-3.5 sm:p-5 sm:pt-5">
            <span className="text-xs font-semibold text-[var(--muted-foreground)]">Rating</span>
            <p className="sports-mono text-xl font-bold text-[var(--primary)] sm:text-2xl">{profile.communityRating}</p>
            <p className="hidden text-xs text-[#006247] sm:block">Community standing</p>
          </CardContent>
        </Card>
      </section>

      {/* Sport Statistics & Earned Badges */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="border-b border-[var(--border)] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Sport records</h2>
          </div>
          {profile.sportStats.length === 0 ? (
            <CardContent className="p-5 pt-5">
              <EmptyState title="No sport statistics yet" description="Completed league and club matches will update your sport records." />
            </CardContent>
          ) : (
            <>
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[#F2F3FF] text-xs font-semibold text-[var(--muted-foreground)]">
                      <th className="px-5 py-2.5">Sport</th>
                      <th className="px-4 py-2.5">Matches</th>
                      <th className="px-4 py-2.5">Wins</th>
                      <th className="px-4 py-2.5">Losses</th>
                      <th className="px-5 py-2.5">Draws</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {profile.sportStats.map((stat) => (
                      <tr key={stat.sport}>
                        <td className="px-5 py-3 font-semibold text-[var(--foreground)]">{stat.sport}</td>
                        <td className="sports-mono px-4 py-3 text-[var(--foreground)]">{stat.matchesPlayed}</td>
                        <td className="sports-mono px-4 py-3 text-[#006247]">{stat.wins}</td>
                        <td className="sports-mono px-4 py-3 text-[var(--muted-foreground)]">{stat.losses}</td>
                        <td className="sports-mono px-5 py-3 text-[var(--muted-foreground)]">{stat.draws}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="divide-y divide-[var(--border)] sm:hidden">
                {profile.sportStats.map((stat) => (
                  <div key={stat.sport} className="flex items-center justify-between gap-2 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--foreground)]">{stat.sport}</p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {stat.matchesPlayed} matches · {stat.wins} wins · {stat.losses} losses
                      </p>
                    </div>
                    <span className="sports-mono text-xs font-semibold text-[var(--primary)]">{stat.draws}D</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        <Card>
          <CardContent className="space-y-3 p-5 pt-5">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Earned badges</h2>
            {earnedBadges.length === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)]">No badges earned yet.</p>
            ) : (
              <div className="space-y-2.5">
                {earnedBadges.map((badge) => (
                  <div
                    key={badge.id}
                    className="flex items-start gap-3 rounded-lg border border-[var(--border)] bg-[#F2F3FF] p-3"
                  >
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E6FAF5] text-[#00513B]">
                      <SportsIcon name="trophy" className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--foreground)]">{badge.name}</p>
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{badge.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Matches */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[var(--foreground)]">Recent matches</h2>
          <span className="text-xs text-[var(--muted-foreground)]">{profile.recentMatches.length} recorded</span>
        </div>
        {profile.recentMatches.length === 0 ? (
          <CardContent className="p-5 pt-5">
            <p className="text-xs text-[var(--muted-foreground)]">No recent matches.</p>
          </CardContent>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {profile.recentMatches.map((match) => (
              <div key={match.matchId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground)]">{match.sport}</p>
                  <p className="sports-mono text-xs text-[var(--muted-foreground)]">{match.date}</p>
                </div>
                <StatusPill tone={resultTone(match.result)}>{match.result}</StatusPill>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
