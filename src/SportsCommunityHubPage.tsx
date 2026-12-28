import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  NotificationBanner,
  PageHeader,
  Spinner,
} from '@manacommunityapp/ui-kit';
import { api } from './lib/api';

type Tab = 'fan-picks' | 'challenges' | 'rankings';
type AnyRec = Record<string, unknown>;

const RANKING_SPORTS = [
  { id: 1, name: 'Badminton' },
  { id: 2, name: 'Table Tennis' },
  { id: 3, name: 'Lawn Tennis' },
  { id: 4, name: 'Squash' },
  { id: 5, name: 'Chess' },
  { id: 6, name: 'Cricket' },
];
const CHALLENGE_SPORTS = ['BADMINTON', 'CRICKET', 'TABLE_TENNIS', 'TENNIS', 'FOOTBALL', 'BASKETBALL', 'CHESS'];

function asList(value: unknown): AnyRec[] {
  if (Array.isArray(value)) return value as AnyRec[];
  if (value && typeof value === 'object') {
    const obj = value as { data?: unknown; content?: unknown };
    if (Array.isArray(obj.data)) return obj.data as AnyRec[];
    if (Array.isArray(obj.content)) return obj.content as AnyRec[];
  }
  return [];
}

function textOf(row: AnyRec, ...keys: string[]): string {
  for (const key of keys) {
    const v = row[key];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
  }
  return '—';
}

export default function SportsCommunityHubPage({
  communityId,
  initialTab = 'fan-picks',
}: {
  communityId?: number;
  initialTab?: Tab;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [fanMatches, setFanMatches] = useState<AnyRec[]>([]);
  const [leaderboard, setLeaderboard] = useState<AnyRec[]>([]);
  const [challenges, setChallenges] = useState<AnyRec[]>([]);
  const [rankings, setRankings] = useState<AnyRec[]>([]);
  const [sportId, setSportId] = useState(1);

  const [challengeTitle, setChallengeTitle] = useState('');
  const [challengeSport, setChallengeSport] = useState('BADMINTON');
  const [challengeFormat, setChallengeFormat] = useState('1v1 Friendly');
  const [challengeVenue, setChallengeVenue] = useState('');

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ variant: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => { setTab(initialTab); }, [initialTab]);

  const loadRankings = useCallback(async (sid: number) => {
    const cid = communityId ?? 1;
    try {
      const res = await api.get<unknown>(`/sports/rankings?sportId=${sid}&communityId=${cid}&season=CURRENT`);
      setRankings(asList(res));
    } catch {
      setRankings([]);
    }
  }, [communityId]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const cid = communityId ?? 1;
    const [fmRes, flRes, chRes, rkRes] = await Promise.allSettled([
      api.get<unknown>('/sports/fan-picks/matches?filter=ALL&sport=ALL'),
      api.get<unknown>(`/sports/fan-picks/leaderboard${communityId ? `?communityId=${communityId}` : ''}`),
      api.get<unknown>('/sports/challenges'),
      api.get<unknown>(`/sports/rankings?sportId=${sportId}&communityId=${cid}&season=CURRENT`),
    ]);
    if (fmRes.status === 'fulfilled') setFanMatches(asList(fmRes.value));
    if (flRes.status === 'fulfilled') setLeaderboard(asList(flRes.value));
    if (chRes.status === 'fulfilled') setChallenges(asList(chRes.value));
    if (rkRes.status === 'fulfilled') setRankings(asList(rkRes.value));
    setLoading(false);
  }, [communityId, sportId]);

  useEffect(() => { void loadAll(); }, [loadAll]);

  async function runAction(msg: string, fn: () => Promise<unknown>) {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      setNotice({ variant: 'success', text: msg });
      await loadAll();
    } catch (cause) {
      setNotice({ variant: 'error', text: cause instanceof Error ? cause.message : 'Action failed.' });
    } finally {
      setBusy(false);
    }
  }

  async function postChallenge(event: FormEvent) {
    event.preventDefault();
    if (!challengeTitle.trim()) return;
    await runAction('Challenge posted.', async () => {
      await api.post('/sports/challenges', {
        title: challengeTitle.trim(),
        sport: challengeSport,
        format: challengeFormat.trim() || '1v1 Friendly',
        venue: challengeVenue.trim() || undefined,
      });
      setChallengeTitle('');
      setChallengeVenue('');
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          title="Fan Picks, Challenges & Rankings"
          description="Match predictions, open friendly challenges, and seasonal player standings."
        />
        <Button size="sm" variant="outline" onClick={() => void loadAll()} disabled={loading || busy}>
          Refresh
        </Button>
      </div>

      {notice ? <NotificationBanner variant={notice.variant} onDismiss={() => setNotice(null)}>{notice.text}</NotificationBanner> : null}

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={tab === 'fan-picks' ? 'primary' : 'outline'} onClick={() => setTab('fan-picks')}>Fan Picks ({fanMatches.length})</Button>
        <Button size="sm" variant={tab === 'challenges' ? 'primary' : 'outline'} onClick={() => setTab('challenges')}>Challenges ({challenges.length})</Button>
        <Button size="sm" variant={tab === 'rankings' ? 'primary' : 'outline'} onClick={() => setTab('rankings')}>Rankings ({rankings.length})</Button>
      </div>

      {loading ? <Spinner label="Loading sports community hub" /> : null}

      {!loading && tab === 'fan-picks' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Match Predictions</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {fanMatches.length === 0 ? <EmptyState title="No matches open" description="Upcoming matches for fan picks appear here." /> : fanMatches.map((m, idx) => {
                const matchId = Number(m.matchId ?? m.id);
                const teamA = textOf(m, 'teamAName', 'teamA', 'sideA');
                const teamB = textOf(m, 'teamBName', 'teamB', 'sideB');
                const status = textOf(m, 'status', 'matchStatus');
                return (
                  <div key={String(matchId || idx)} className="space-y-2 rounded-lg border p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{teamA} vs {teamB}</span>
                      <Badge>{status}</Badge>
                    </div>
                    {status.toUpperCase() === 'OPEN' && matchId ? (
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => void runAction(`Picked ${teamA}.`, () => api.post('/sports/fan-picks', { matchId, pickedSide: 'TEAM_A' }))}>Pick {teamA}</Button>
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => void runAction(`Picked ${teamB}.`, () => api.post('/sports/fan-picks', { matchId, pickedSide: 'TEAM_B' }))}>Pick {teamB}</Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Fan Leaderboard</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {leaderboard.length === 0 ? <EmptyState title="No leaderboard yet" description="Fan points appear here." /> : leaderboard.slice(0, 10).map((entry, idx) => (
                <div key={String(entry.userId ?? idx)} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                  <span className="truncate font-medium">#{idx + 1} {textOf(entry, 'displayName', 'userName', 'name')}</span>
                  <Badge variant="success">{textOf(entry, 'points', 'totalPoints', 'score')} pts</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {!loading && tab === 'challenges' ? (
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Post Friendly Challenge</CardTitle></CardHeader>
            <CardContent>
              <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" onSubmit={(e) => void postChallenge(e)}>
                <Input required placeholder="Challenge title" value={challengeTitle} onChange={(e) => setChallengeTitle(e.target.value)} />
                <select aria-label="Sport" className="rounded-lg border bg-white px-3 py-2 text-sm" value={challengeSport} onChange={(e) => setChallengeSport(e.target.value)}>
                  {CHALLENGE_SPORTS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
                <Input placeholder="Format" value={challengeFormat} onChange={(e) => setChallengeFormat(e.target.value)} />
                <Input placeholder="Venue" value={challengeVenue} onChange={(e) => setChallengeVenue(e.target.value)} />
                <Button type="submit" disabled={busy}>Post challenge</Button>
              </form>
            </CardContent>
          </Card>
          {challenges.length === 0 ? <EmptyState title="No open challenges" description="Friendly player challenges appear here." /> : (
            <div className="grid gap-4 md:grid-cols-2">
              {challenges.map((ch, idx) => {
                const cid = Number(ch.id);
                const status = textOf(ch, 'status');
                return (
                  <Card key={String(cid || idx)}>
                    <CardContent className="space-y-2 p-4 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{textOf(ch, 'title')}</span>
                        <Badge variant={status === 'OPEN' ? 'success' : 'default'}>{status}</Badge>
                      </div>
                      <p className="text-xs text-slate-500">{[textOf(ch, 'sport'), textOf(ch, 'format'), textOf(ch, 'venue')].filter((v) => v !== '—').join(' · ')}</p>
                      {status.toUpperCase() === 'OPEN' && cid ? (
                        <div className="flex gap-2">
                          <Button size="sm" disabled={busy} onClick={() => void runAction('Challenge accepted.', () => api.post(`/sports/challenges/${cid}/accept`))}>Accept</Button>
                          <Button size="sm" variant="outline" disabled={busy} onClick={() => void runAction('Challenge cancelled.', () => api.post(`/sports/challenges/${cid}/cancel`))}>Cancel</Button>
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {!loading && tab === 'rankings' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {RANKING_SPORTS.map((s) => (
              <Button key={s.id} size="sm" variant={sportId === s.id ? 'primary' : 'outline'} onClick={() => { setSportId(s.id); void loadRankings(s.id); }}>
                {s.name}
              </Button>
            ))}
          </div>
          {rankings.length === 0 ? <EmptyState title="No rankings yet" description="Player rankings for this sport appear here." /> : (
            <Card>
              <CardContent className="divide-y p-4">
                {rankings.map((r, idx) => (
                  <div key={String(r.id ?? idx)} className="flex items-center justify-between py-2.5 text-sm">
                    <span><strong className="mr-2 text-indigo-700">#{textOf(r, 'rankPosition', 'rank') === '—' ? idx + 1 : textOf(r, 'rankPosition', 'rank')}</strong>{textOf(r, 'playerName', 'userName', 'name')}</span>
                    <span className="text-xs text-slate-500">{textOf(r, 'points', 'ratingPoints')} pts · W {textOf(r, 'wins')} / L {textOf(r, 'losses')}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      ) : null}
    </div>
  );
}
