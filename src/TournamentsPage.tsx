import { useCallback, useEffect, useState } from 'react';
import { Button, Card, CardContent, EmptyState, NodControlPanel, NotificationBanner, PageHeader, Spinner } from '@manacommunityapp/ui-kit';
import { createAutomationApi, createNodApi, createSportsPortalApi, NOD_PORTAL_PROFILES, type AutomationFixtureScheduleResult, type SportsTournamentSummary } from '@manacommunityapp/api-sdk';
import { api } from './lib/api';
import { SportsIcon, StatusPill, type StatusPillTone } from './components/SportsUi';

const sports = createSportsPortalApi(api);
const automationApi = createAutomationApi();
const nodApi = createNodApi({ portal: 'sports' });
const nodProfile = NOD_PORTAL_PROFILES.sports;

type FeedMatch = Record<string, unknown>;

function statusTone(status?: string | null): StatusPillTone {
  const s = (status || '').toUpperCase();
  if (s.includes('OPEN') || s.includes('ACTIVE') || s === 'LIVE') return 'success';
  if (s.includes('CLOS') || s.includes('PENDING') || s.includes('UPCOMING')) return 'warning';
  if (s.includes('CANCEL')) return 'error';
  return 'neutral';
}

function asFeedList(value: unknown): FeedMatch[] {
  if (Array.isArray(value)) return value as FeedMatch[];
  if (value && typeof value === 'object') {
    const obj = value as { data?: unknown; content?: unknown };
    if (Array.isArray(obj.data)) return obj.data as FeedMatch[];
    if (Array.isArray(obj.content)) return obj.content as FeedMatch[];
  }
  return [];
}

function textOf(row: FeedMatch, ...keys: string[]): string {
  for (const key of keys) {
    const v = row[key];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
  }
  return '—';
}

export default function TournamentsPage() {
  const [rows, setRows] = useState<SportsTournamentSummary[]>([]);
  const [feedMatches, setFeedMatches] = useState<FeedMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [aiSchedules, setAiSchedules] = useState<Record<number, AutomationFixtureScheduleResult & { byAi: boolean }>>({});
  const [aiBusyId, setAiBusyId] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tournaments, liveFeed, completedFeed] = await Promise.allSettled([
        sports.getCommunityTournaments(),
        api.get<unknown>('/sports/live-feed'),
        api.get<unknown>('/sports/recent-completed?limit=4'),
      ]);
      if (tournaments.status === 'rejected') throw tournaments.reason;
      setRows(tournaments.value);
      const liveRows = liveFeed.status === 'fulfilled' ? asFeedList(liveFeed.value) : [];
      const doneRows = completedFeed.status === 'fulfilled' ? asFeedList(completedFeed.value) : [];
      setFeedMatches([...liveRows, ...doneRows].slice(0, 4));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load tournaments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function generateFixtures(row: SportsTournamentSummary) {
    setAiBusyId(row.id);
    try {
      const firstEvent = row.sportsEvents?.[0];
      const totalParticipants = (row.sportsEvents || []).reduce((acc, ev) => acc + (ev.registeredCount || ev.maxParticipants || 8), 0) || 16;
      const res = await automationApi.generateTournamentSchedule({
        tournamentName: row.name,
        sport: firstEvent?.sport?.name || 'Multi-Sport',
        participantCount: totalParticipants,
        venueName: firstEvent?.venue?.name || 'Main Court',
      });
      setAiSchedules((prev) => ({ ...prev, [row.id]: { ...res.data, byAi: res.status === 'success' } }));
    } finally {
      setAiBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Community tournaments"
        description="Browse active tournaments, inspect event capacity, and generate fixture plans."
        actions={
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
            <SportsIcon name="refresh" className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      {error ? <NotificationBanner variant="error">{error}</NotificationBanner> : null}

      {loading ? (
        <div className="grid min-h-40 place-items-center">
          <Spinner label="Loading tournaments" />
        </div>
      ) : !error && !rows.length ? (
        <EmptyState
          title="No tournaments listed"
          description="Tournaments created for your active community will appear here."
          action={<Button size="sm" variant="outline" onClick={() => void refresh()}>Retry</Button>}
        />
      ) : null}

      {!loading && !error && rows.length > 0 ? (
        <section aria-label="Tournament list" className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {rows.map((row) => {
            const expanded = selected === row.id;
            const schedule = aiSchedules[row.id];
            return (
              <Card key={row.id} className="overflow-hidden">
                <CardContent className="space-y-4 p-5 pt-5">
                  <header className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <h2 className="text-base font-semibold text-[var(--foreground)]">{row.name}</h2>
                      <p className="sports-mono text-xs text-[var(--muted-foreground)]">
                        {row.eventDateStart || 'Date pending'}
                        {row.eventDateEnd ? ` – ${row.eventDateEnd}` : ''}
                      </p>
                    </div>
                    <StatusPill tone={statusTone(row.registrationStatus)} dot>
                      {row.registrationStatus || 'Scheduled'}
                    </StatusPill>
                  </header>

                  {row.description ? (
                    <p className="text-sm text-[var(--muted-foreground)]">{row.description}</p>
                  ) : null}

                  {expanded ? (
                    <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[#F2F3FF] p-3">
                      {(row.sportsEvents || []).length ? (
                        <ul className="divide-y divide-[var(--border)]">
                          {row.sportsEvents!.map((event) => (
                            <li key={event.id} className="py-2.5 first:pt-0 last:pb-0">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[var(--foreground)]">{event.name}</span>
                                <span className="sports-mono text-xs text-[var(--muted-foreground)]">
                                  {event.registeredCount ?? '—'} / {event.maxParticipants ?? '—'} registered
                                </span>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--muted-foreground)]">
                                {[event.sport?.name, event.venue?.name, event.eventDateStart].filter(Boolean).map((part) => (
                                  <span key={part}>{part}</span>
                                ))}
                                {event.status ? (
                                  <StatusPill tone={statusTone(event.status)}>{event.status}</StatusPill>
                                ) : null}
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-[var(--muted-foreground)]">No sports events listed for this tournament yet.</p>
                      )}
                    </div>
                  ) : null}

                  {schedule ? (
                    <div className="space-y-2 rounded-lg border border-[#004AC6]/30 bg-[#FEF3C7]/45 p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#004AC6]">
                          <SportsIcon name="sparkles" className="h-4 w-4" />
                          {schedule.byAi ? 'Generated fixture plan' : 'Rough outline (AI unavailable)'} · {schedule.format}
                        </span>
                        <span className="sports-mono font-semibold text-[var(--foreground)]">
                          {schedule.totalRounds} rounds · ~{schedule.estimatedDurationHours}h
                        </span>
                      </div>
                      <ul className="space-y-1 text-[var(--foreground)]">
                        {schedule.rounds.map((r) => (
                          <li key={r.round} className="flex flex-wrap items-center justify-between gap-2">
                            <span>{r.label} ({r.matchesCount} matches)</span>
                            <span className="sports-mono text-[var(--muted-foreground)]">{r.slotHint}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <footer className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
                    <Button
                      variant={expanded ? 'outline' : 'primary'}
                      size="sm"
                      onClick={() => setSelected(expanded ? null : row.id)}
                    >
                      {expanded ? 'Hide events' : 'View events'}
                    </Button>
                    <Button
                      variant={expanded ? 'primary' : 'outline'}
                      size="sm"
                      disabled={aiBusyId === row.id}
                      onClick={() => void generateFixtures(row)}
                    >
                      <SportsIcon name="sparkles" className="h-4 w-4" />
                      {aiBusyId === row.id ? 'Scheduling…' : schedule ? 'Regenerate fixture plan' : 'Generate fixture plan'}
                    </Button>
                  </footer>
                </CardContent>
              </Card>
            );
          })}
        </section>
      ) : null}

      {!loading && !error && feedMatches.length > 0 ? (
        <section aria-label="Match feed" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--foreground)]">Match feed</h2>
            <span className="text-xs text-[var(--muted-foreground)]">Live now and recent tournament results</span>
          </div>
          <Card>
            <div className="divide-y divide-[var(--border)]">
              {feedMatches.map((match, idx) => {
                const status = textOf(match, 'status');
                const scoreA = match.scoreTeamA ? String(match.scoreTeamA) : null;
                const scoreB = match.scoreTeamB ? String(match.scoreTeamB) : null;
                return (
                  <div key={String(match.matchId ?? match.id ?? idx)} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill tone={status === 'LIVE' ? 'success' : 'neutral'} dot={status === 'LIVE'}>
                          {status === 'LIVE' ? 'Live now' : status}
                        </StatusPill>
                        <span className="text-xs text-[var(--muted-foreground)]">
                          {[textOf(match, 'tournamentName', 'eventName'), textOf(match, 'roundName')].filter((v) => v !== '—').join(' · ')}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[var(--foreground)]">
                        {textOf(match, 'teamAName')} vs {textOf(match, 'teamBName')}
                      </p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {match.winnerName ? `Winner: ${textOf(match, 'winnerName')} · ` : ''}
                        {textOf(match, 'venueName')}
                      </p>
                    </div>
                    {(scoreA || scoreB) ? (
                      <span className="sports-mono text-xs font-semibold text-[var(--foreground)]">
                        {scoreA ?? '—'}{scoreB ? ` vs ${scoreB}` : ''}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Card>
        </section>
      ) : null}

      <NodControlPanel
        client={nodApi}
        appId={nodProfile.id}
        portalName={nodProfile.name}
        skillName={nodProfile.skill}
        defaultWorkflow={nodProfile.defaultWorkflows[0]}
        guardrails={nodProfile.guardrails}
      />
    </div>
  );
}
