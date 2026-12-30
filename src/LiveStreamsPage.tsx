import { useCallback, useEffect, useState } from 'react';
import { Button, Card, CardContent, EmptyState, NotificationBanner, PageHeader, Spinner } from '@manacommunityapp/ui-kit';
import { api } from './lib/api';
import { liveStreams, type LiveStreamSummary } from './lib/liveStreams';
import { SportsIcon, StatusPill } from './components/SportsUi';
import LiveStreamManager from './LiveStreamManager';
import LiveStreamViewer from './LiveStreamViewer';

interface MatchRow {
  matchId: number;
  roundName?: string | null;
  teamAName?: string | null;
  teamBName?: string | null;
  placeholderTeamA?: string | null;
  placeholderTeamB?: string | null;
  scheduledAt?: string | null;
  status: string;
}
type Open = { mode: 'watch' | 'manage'; id: number; name: string };

const matchName = (match: MatchRow) =>
  `${match.teamAName || match.placeholderTeamA || 'TBD'} vs ${match.teamBName || match.placeholderTeamB || 'TBD'}`;

export default function LiveStreamsPage({ canManage }: { canManage: boolean }) {
  const [live, setLive] = useState<LiveStreamSummary[]>([]);
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<Open | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [streams, page] = await Promise.all([
        liveStreams.liveNow('match'),
        canManage ? api.get<{ content: MatchRow[] }>('/sports/matches?size=50') : Promise.resolve({ content: [] }),
      ]);
      setLive(streams);
      setMatches(page.content.filter((match) => match.status !== 'COMPLETED' && match.status !== 'CANCELLED'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Live streams could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const close = () => {
    setOpen(null);
    void refresh();
  };
  if (open?.mode === 'watch') return <LiveStreamViewer owner={{ kind: 'match', id: open.id }} onBack={close} />;
  if (open?.mode === 'manage') return <LiveStreamManager owner={{ kind: 'match', id: open.id }} name={open.name} onBack={close} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live streams"
        description="Watch live community broadcasts, switch camera feeds, or manage active match streams."
        actions={
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
            <SportsIcon name="refresh" className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      {error ? <NotificationBanner variant="error">{error}</NotificationBanner> : null}
      {loading ? <div className="grid min-h-40 place-items-center"><Spinner label="Loading live streams" /></div> : null}

      {!loading && !error ? (
        <>
          {live.length ? (
            <section aria-label="Active broadcasts" className="grid gap-4 lg:grid-cols-2">
              {live.map((stream) => (
                <Card key={stream.id}>
                  <CardContent className="flex flex-col justify-between gap-4 p-5 pt-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <h2 className="text-base font-semibold text-[var(--foreground)]">{stream.title}</h2>
                        <p className="sports-mono text-xs text-[var(--muted-foreground)]">Stream #{stream.id}</p>
                      </div>
                      <StatusPill tone="success" dot>
                        Live
                      </StatusPill>
                    </div>
                    <div className="border-t border-[var(--border)] pt-3">
                      <Button size="sm" onClick={() => setOpen({ mode: 'watch', id: stream.id, name: stream.title })}>
                        <SportsIcon name="live" className="h-4 w-4" />
                        Watch broadcast
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </section>
          ) : (
            <EmptyState
              title="No active broadcasts"
              description="No match is being broadcast right now."
              action={<Button size="sm" variant="outline" onClick={() => void refresh()}>Refresh</Button>}
            />
          )}

          {canManage ? (
            <Card>
              <CardContent className="space-y-4 p-5 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--foreground)]">Stream manager controls</h2>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Permission-gated controls for active video feeds and broadcast state.
                    </p>
                  </div>
                  <StatusPill tone="neutral">
                    <SportsIcon name="lock" className="h-3.5 w-3.5" />
                    Manager role active
                  </StatusPill>
                </div>

                {matches.length ? (
                  <ul className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
                    {matches.map((match) => (
                      <li key={match.matchId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-[var(--foreground)]">{matchName(match)}</p>
                          <p className="text-xs text-[var(--muted-foreground)]">
                            {[
                              match.roundName,
                              match.scheduledAt
                                ? new Date(match.scheduledAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
                                : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || 'Schedule pending'}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setOpen({ mode: 'manage', id: match.matchId, name: matchName(match) })}
                        >
                          <SportsIcon name="camera" className="h-4 w-4" />
                          Manage stream
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-[var(--muted-foreground)]">There are no upcoming or live matches.</p>
                )}
              </CardContent>
            </Card>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
