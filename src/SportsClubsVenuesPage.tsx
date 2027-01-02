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
  Select,
  Spinner,
  StatCard,
} from '@manacommunityapp/ui-kit';
import { api } from './lib/api';
import { StatusPill, StitchTabs } from './components/SportsUi';

export type ClubsVenuesTab = 'feed' | 'my-teams' | 'my-auctions' | 'venues';

type AnyRec = Record<string, unknown>;

const TABS: Array<{ id: ClubsVenuesTab; label: string }> = [
  { id: 'feed', label: 'Match feed' },
  { id: 'my-teams', label: 'My teams' },
  { id: 'my-auctions', label: 'My auctions' },
  { id: 'venues', label: 'Venues' },
];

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

function MatchCard({ match }: { match: AnyRec }) {
  const status = textOf(match, 'status');
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[var(--foreground)]">
          {textOf(match, 'teamAName')} vs {textOf(match, 'teamBName')}
        </span>
        <StatusPill tone={status === 'LIVE' ? 'success' : 'neutral'} dot={status === 'LIVE'}>
          {status}
        </StatusPill>
      </div>
      <p className="mt-1 text-xs text-[var(--muted-foreground)]">
        {textOf(match, 'sportName')} · {textOf(match, 'tournamentName', 'eventName')} · {textOf(match, 'roundName')}
      </p>
      {(match.scoreTeamA || match.scoreTeamB) ? (
        <p className="sports-mono mt-1 font-semibold text-[#006247]">
          {textOf(match, 'scoreTeamA')} — {textOf(match, 'scoreTeamB')}
        </p>
      ) : null}
      <p className="mt-1 text-xs text-[var(--muted-foreground)]">
        {match.winnerName ? `Winner: ${textOf(match, 'winnerName')} · ` : ''}
        {textOf(match, 'venueName')}
        {match.scheduledAt ? ` · ${textOf(match, 'scheduledAt')}` : ''}
      </p>
    </div>
  );
}

export default function SportsClubsVenuesPage({
  canManageVenues = false,
  initialTab = 'feed',
}: {
  canManageVenues?: boolean;
  initialTab?: ClubsVenuesTab;
}) {
  const [tab, setTab] = useState<ClubsVenuesTab>(initialTab);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ variant: 'success' | 'error'; text: string } | null>(null);

  const [liveMatches, setLiveMatches] = useState<AnyRec[]>([]);
  const [upcomingMatches, setUpcomingMatches] = useState<AnyRec[]>([]);
  const [recentCompleted, setRecentCompleted] = useState<AnyRec[]>([]);
  const [myTeams, setMyTeams] = useState<AnyRec[]>([]);
  const [watchedAuctions, setWatchedAuctions] = useState<AnyRec[]>([]);
  const [allAuctions, setAllAuctions] = useState<AnyRec[]>([]);
  const [venues, setVenues] = useState<AnyRec[]>([]);

  const [venueName, setVenueName] = useState('');
  const [venueArea, setVenueArea] = useState('');
  const [venueType, setVenueType] = useState('INDOOR');
  const [venueCapacity, setVenueCapacity] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await Promise.allSettled([
        api.get<unknown>('/sports/live-feed'),
        api.get<unknown>('/sports/upcoming-feed?limit=15'),
        api.get<unknown>('/sports/recent-completed?limit=20'),
        api.get<unknown>('/auction/teams/captain/mine'),
        api.get<unknown>('/auction/watch'),
        api.get<unknown>('/auction/config/all'),
        api.get<unknown>('/venues'),
      ]);
      setLiveMatches(res[0].status === 'fulfilled' ? asList(res[0].value) : []);
      setUpcomingMatches(res[1].status === 'fulfilled' ? asList(res[1].value) : []);
      setRecentCompleted(res[2].status === 'fulfilled' ? asList(res[2].value) : []);
      setMyTeams(res[3].status === 'fulfilled' ? asList(res[3].value) : []);
      setWatchedAuctions(res[4].status === 'fulfilled' ? asList(res[4].value) : []);
      setAllAuctions(res[5].status === 'fulfilled' ? asList(res[5].value) : []);
      setVenues(res[6].status === 'fulfilled' ? asList(res[6].value) : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function runAction(successText: string, fn: () => Promise<unknown>) {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      setNotice({ variant: 'success', text: successText });
      await loadAll();
    } catch (err) {
      setNotice({ variant: 'error', text: err instanceof Error ? err.message : 'Request failed.' });
    } finally {
      setBusy(false);
    }
  }

  const createVenue = (e: FormEvent) => {
    e.preventDefault();
    if (!venueName.trim()) return;
    void runAction('Venue added.', async () => {
      await api.post('/venues', {
        name: venueName.trim(),
        area: venueArea.trim() || undefined,
        venueType,
        capacity: venueCapacity ? Number(venueCapacity) : undefined,
      });
      setVenueName('');
      setVenueArea('');
      setVenueCapacity('');
    });
  };

  const watchedIds = new Set(
    watchedAuctions
      .map((w) => w.configId ?? w.auctionConfigId ?? w.id)
      .filter((id) => id !== undefined && id !== null)
      .map(String),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Match Feed, My Teams, Auctions & Venues"
        description="Follow live, upcoming, and completed matches, manage teams you captain, watch player auctions, and browse sports venues."
      />

      {notice && (
        <NotificationBanner variant={notice.variant} onDismiss={() => setNotice(null)}>
          {notice.text}
        </NotificationBanner>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Live / Upcoming Matches" value={liveMatches.length + upcomingMatches.length} helper={`Live now: ${liveMatches.length}`} />
        <StatCard label="My Captain Teams" value={myTeams.length} />
        <StatCard label="Watched Auctions" value={watchedAuctions.length} helper={`Total: ${allAuctions.length}`} />
        <StatCard label="Sports Venues" value={venues.length} />
      </div>

      <StitchTabs tabs={TABS} activeId={tab} onChange={setTab} ariaLabel="Match feed and clubs sections" />

      {loading ? (
        <div className="grid min-h-40 place-items-center">
          <Spinner label="Loading sports data" />
        </div>
      ) : null}

      {!loading && tab === 'feed' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader><CardTitle>Live Now ({liveMatches.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {liveMatches.length === 0 ? <EmptyState title="No live matches" description="Ongoing tournament matches appear here." /> : liveMatches.map((m, idx) => <MatchCard key={String(m.matchId ?? idx)} match={m} />)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Upcoming ({upcomingMatches.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {upcomingMatches.length === 0 ? <EmptyState title="No upcoming matches" description="Scheduled fixtures appear here." /> : upcomingMatches.map((m, idx) => <MatchCard key={String(m.matchId ?? idx)} match={m} />)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Recent Results ({recentCompleted.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {recentCompleted.length === 0 ? <EmptyState title="No recent results" description="Completed match scores appear here." /> : recentCompleted.map((m, idx) => <MatchCard key={String(m.matchId ?? idx)} match={m} />)}
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && tab === 'my-teams' && (
        <Card>
          <CardHeader><CardTitle>Teams I Captain ({myTeams.length})</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {myTeams.length === 0 ? (
              <EmptyState title="No captain teams yet" description="Teams where you are assigned or nominated as captain appear here." />
            ) : (
              myTeams.map((team, idx) => (
                <div key={String(team.id ?? team.teamId ?? idx)} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                  <div>
                    <p className="font-semibold">{textOf(team, 'teamName', 'name')}</p>
                    <p className="text-xs text-slate-500">
                      Purse: {textOf(team, 'remainingPurse', 'purse', 'budget')} · Players: {textOf(team, 'playerCount', 'playersCount')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={team.captainConfirmed ? 'success' : 'default'}>
                      {team.captainConfirmed ? 'Confirmed' : textOf(team, 'status')}
                    </Badge>
                    {!team.captainConfirmed && team.id ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void runAction('Captaincy confirmed.', () => api.put(`/auction/teams/${String(team.id)}/confirm-captain?confirm=true`, {}))}
                      >
                        Confirm
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {!loading && tab === 'my-auctions' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Watched Auctions ({watchedAuctions.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {watchedAuctions.length === 0 ? (
                <EmptyState title="No watched auctions" description="Watch any active or upcoming player auction to track it here." />
              ) : (
                watchedAuctions.map((w, idx) => {
                  const cid = String(w.configId ?? w.auctionConfigId ?? w.id ?? idx);
                  return (
                    <div key={cid} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                      <div>
                        <p className="font-semibold">{textOf(w, 'name', 'title', 'auctionName', 'eventName')}</p>
                        <p className="text-xs text-slate-500">Config #{cid} · {textOf(w, 'status')}</p>
                      </div>
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => void runAction('Removed from watchlist.', () => api.delete(`/auction/watch/${cid}`))}>
                        Unwatch
                      </Button>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>All Auctions ({allAuctions.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {allAuctions.length === 0 ? (
                <EmptyState title="No auctions configured" description="Tournament player auctions appear here." />
              ) : (
                allAuctions.map((a, idx) => {
                  const cid = String(a.id ?? a.configId ?? idx);
                  const isWatched = watchedIds.has(cid);
                  return (
                    <div key={cid} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                      <div>
                        <p className="font-semibold">{textOf(a, 'name', 'title', 'auctionName', 'eventName')}</p>
                        <p className="text-xs text-slate-500">{textOf(a, 'sportName', 'sport')} · {textOf(a, 'status')}</p>
                      </div>
                      <Button
                        size="sm"
                        variant={isWatched ? 'outline' : 'primary'}
                        disabled={busy}
                        onClick={() => void runAction(isWatched ? 'Removed from watchlist.' : 'Auction added to watchlist.', () => isWatched ? api.delete(`/auction/watch/${cid}`) : api.post(`/auction/watch/${cid}`, {}))}
                      >
                        {isWatched ? 'Unwatch' : 'Watch'}
                      </Button>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && tab === 'venues' && (
        <div className="space-y-4">
          {canManageVenues ? (
            <Card>
              <CardHeader><CardTitle>Add Sports Venue</CardTitle></CardHeader>
              <CardContent>
                <form onSubmit={createVenue} className="grid gap-3 sm:grid-cols-4">
                  <Input placeholder="Venue name" value={venueName} onChange={(e) => setVenueName(e.target.value)} required />
                  <Input placeholder="Area / Court block" value={venueArea} onChange={(e) => setVenueArea(e.target.value)} />
                  <Select value={venueType} onChange={(e) => setVenueType(e.target.value)}>
                    <option value="INDOOR">Indoor</option>
                    <option value="OUTDOOR">Outdoor</option>
                    <option value="SWIMMING_POOL">Swimming Pool</option>
                    <option value="CLUBHOUSE">Clubhouse</option>
                  </Select>
                  <div className="flex gap-2">
                    <Input type="number" min="1" placeholder="Capacity" value={venueCapacity} onChange={(e) => setVenueCapacity(e.target.value)} />
                    <Button type="submit" disabled={busy}>Add</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader><CardTitle>Community Sports Venues ({venues.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {venues.length === 0 ? (
                <EmptyState title="No venues configured" description="Community courts, grounds, and indoor halls appear here." />
              ) : (
                venues.map((v, idx) => (
                  <div key={String(v.id ?? idx)} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                    <div>
                      <p className="font-semibold">{textOf(v, 'name')}</p>
                      <p className="text-xs text-slate-500">
                        {textOf(v, 'venueType')} · {textOf(v, 'area', 'address', 'city')}
                        {v.capacity ? ` · Cap ${String(v.capacity)}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {v.openingTime || v.closingTime ? <Badge>{textOf(v, 'openingTime')}–{textOf(v, 'closingTime')}</Badge> : null}
                      {canManageVenues && v.id ? (
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => void runAction('Venue deleted.', () => api.delete(`/venues/${String(v.id)}`))}>
                          Delete
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
