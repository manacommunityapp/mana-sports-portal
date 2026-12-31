import { useCallback, useEffect, useState } from 'react';
import { createPortalModulesApi, type PortalRecord } from '@manacommunityapp/api-sdk';
import { Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Input, NotificationBanner, PageHeader, Spinner, StatCard } from '@manacommunityapp/ui-kit';
import { api } from './lib/api';
import { SportsIcon, StatusPill, StitchTabs } from './components/SportsUi';

const ext = createPortalModulesApi(api);
type SportsTab = 'auction' | 'subscriptions-waitlist' | 'referees-sponsors' | 'merch-deposits';

const OPS_TABS: ReadonlyArray<{ id: SportsTab; label: string }> = [
  { id: 'auction', label: 'Live player auction' },
  { id: 'subscriptions-waitlist', label: 'Subscriptions & waitlist' },
  { id: 'referees-sponsors', label: 'Referees & sponsors' },
  { id: 'merch-deposits', label: 'Merchandise & deposits' },
];

function textOf(row: PortalRecord, ...keys: string[]): string {
  for (const key of keys) {
    const v = row[key];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
  }
  return '-';
}

function sportOf(tournament: PortalRecord | undefined): string {
  const sport = tournament?.sport;
  if (sport && typeof sport === 'object') return textOf(sport as PortalRecord, 'name');
  return tournament ? textOf(tournament, 'sportName', 'sport') : '-';
}

export default function SportsOpsExtPage({ canManageAllSubscriptions = false }: { canManageAllSubscriptions?: boolean }) {
  const [tab, setTab] = useState<SportsTab>('auction');
  const [configId, setConfigId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ variant: 'success' | 'error'; text: string } | null>(null);

  const [currentPlayer, setCurrentPlayer] = useState<PortalRecord>({});
  const [auctionPlayers, setAuctionPlayers] = useState<PortalRecord[]>([]);
  const [auctionTeams, setAuctionTeams] = useState<PortalRecord[]>([]);
  const [subscriptions, setSubscriptions] = useState<PortalRecord[]>([]);
  const [waitlist, setWaitlist] = useState<PortalRecord[]>([]);
  const [referees, setReferees] = useState<PortalRecord[]>([]);
  const [sponsors, setSponsors] = useState<PortalRecord[]>([]);
  const [merchandise, setMerchandise] = useState<PortalRecord[]>([]);
  const [deposits, setDeposits] = useState<PortalRecord[]>([]);

  const [tournaments, setTournaments] = useState<PortalRecord[]>([]);
  const [tournamentId, setTournamentId] = useState('');
  const [teamId, setTeamId] = useState('');
  const [people, setPeople] = useState<PortalRecord[]>([]);
  const [refereeId, setRefereeId] = useState('');
  const [refName, setRefName] = useState('');
  const [sponsorName, setSponsorName] = useState('');
  const [merchName, setMerchName] = useState('');
  const [merchPrice, setMerchPrice] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    const activeConfigId = configId.trim();
    try {
      const [subRes, waitRes, refRes, sponRes, merchRes, depRes, tourRes] = await Promise.allSettled([
        canManageAllSubscriptions ? ext.listAllCourtSubscriptions() : ext.listMyCourtSubscriptions(),
        ext.listMySportsWaitlist(),
        ext.listReferees(),
        ext.listSponsors(),
        ext.listSportsMerchandise(),
        ext.listSportsDeposits(),
        api.get<PortalRecord[]>('/sports/tournaments/community'),
      ]);
      if (subRes.status === 'fulfilled') setSubscriptions(subRes.value);
      if (waitRes.status === 'fulfilled') setWaitlist(waitRes.value);
      if (refRes.status === 'fulfilled') setReferees(refRes.value);
      if (sponRes.status === 'fulfilled') setSponsors(sponRes.value);
      if (merchRes.status === 'fulfilled') setMerchandise(merchRes.value);
      if (depRes.status === 'fulfilled') setDeposits(depRes.value);
      if (tourRes.status === 'fulfilled') setTournaments(Array.isArray(tourRes.value) ? tourRes.value : []);
      if (!activeConfigId) {
        setCurrentPlayer({});
        setAuctionPlayers([]);
        setAuctionTeams([]);
      } else {
        const [curRes, playersRes, teamsRes] = await Promise.allSettled([
          ext.getAuctionCurrentPlayer(activeConfigId),
          ext.listAuctionPlayers(activeConfigId),
          ext.listAuctionTeams(activeConfigId),
        ]);
        setCurrentPlayer(curRes.status === 'fulfilled' ? curRes.value : {});
        setAuctionPlayers(playersRes.status === 'fulfilled' ? playersRes.value : []);
        setAuctionTeams(teamsRes.status === 'fulfilled' ? teamsRes.value : []);
      }
    } finally {
      setLoading(false);
    }
  }, [configId, canManageAllSubscriptions]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function runAction(msg: string, fn: () => Promise<unknown>) {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      setNotice({ variant: 'success', text: msg });
      await loadAll();
    } catch (err) {
      setNotice({ variant: 'error', text: err instanceof Error ? err.message : 'Request failed' });
    } finally {
      setBusy(false);
    }
  }

  async function findPeople() {
    if (!refName.trim()) return;
    try {
      const found = await api.get<PortalRecord[]>(`/users/search?query=${encodeURIComponent(refName.trim())}`);
      setPeople(Array.isArray(found) ? found : []);
      setRefereeId('');
      if (!Array.isArray(found) || found.length === 0) setNotice({ variant: 'error', text: 'Nobody in this community has that name.' });
    } catch (err) {
      setNotice({ variant: 'error', text: err instanceof Error ? err.message : 'Search failed' });
    }
  }

  const tournament = tournaments.find((t) => String(t.id) === tournamentId);
  const tournamentName = (id: unknown) => {
    const found = tournaments.find((t) => t.id === id);
    return found ? textOf(found, 'name', 'title') : 'Tournament';
  };
  const tournamentSelect = (
    <select
      aria-label="Tournament"
      className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
      value={tournamentId}
      onChange={(e) => setTournamentId(e.target.value)}
    >
      <option value="">{tournaments.length === 0 ? 'No tournaments yet' : 'Choose a tournament'}</option>
      {tournaments.map((t) => <option key={String(t.id)} value={String(t.id)}>{textOf(t, 'name', 'title')}</option>)}
    </select>
  );

  const playerId = currentPlayer.playerId ?? currentPlayer.id;
  const nextBid = Number(currentPlayer.nextBid ?? currentPlayer.basePrice ?? 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sports operations"
        description="Permission-gated hub for live player auctions, court waitlists, referees, sponsors, and held deposits."
        actions={
          <StatusPill tone="success">
            <SportsIcon name="shield" className="h-3.5 w-3.5" />
            Operations access active
          </StatusPill>
        }
      />

      {notice ? <NotificationBanner variant={notice.variant} onDismiss={() => setNotice(null)}>{notice.text}</NotificationBanner> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Auction pool" value={auctionPlayers.length} helper={`Teams: ${auctionTeams.length}`} />
        <StatCard label="Court subscriptions" value={subscriptions.length} helper={`Waitlist: ${waitlist.length}`} />
        <StatCard label="Referees & sponsors" value={referees.length + sponsors.length} />
        <StatCard label="Security deposits" value={deposits.length} helper={`Merch SKUs: ${merchandise.length}`} />
      </div>

      <StitchTabs tabs={OPS_TABS} activeId={tab} onChange={setTab} ariaLabel="Sports operations sections" />

      {loading ? (
        <div className="grid min-h-40 place-items-center">
          <Spinner label="Loading sports operations" />
        </div>
      ) : null}

      {!loading && tab === 'auction' && (
        <div className="space-y-4">
          <Card>
            <CardContent className="flex flex-wrap items-end justify-between gap-3 p-4 pt-4">
              <label className="flex min-w-60 flex-1 flex-col gap-1.5 text-xs font-semibold text-[var(--foreground)]">
                Auction config ID
                <Input
                  className="sports-mono"
                  placeholder="Enter auction config ID (e.g. 1)"
                  value={configId}
                  onChange={(e) => setConfigId(e.target.value)}
                />
              </label>
              <Button size="sm" variant="outline" disabled={!configId.trim()} onClick={() => void loadAll()}>
                Load auction
              </Button>
            </CardContent>
          </Card>

          {!configId.trim() ? (
            <EmptyState
              title="No auction selected"
              description="Enter a live auction config ID above to view players on the block, team purses, and place bids."
            />
          ) : (
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
              <Card className="border-2 border-[#004AC6]/40 lg:col-span-2">
                <CardContent className="space-y-4 p-5 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <StatusPill tone="success">On the block</StatusPill>
                      <h2 className="text-lg font-bold text-[var(--foreground)]">
                        {textOf(currentPlayer, 'playerName', 'name')}
                      </h2>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        Auction Config #{configId.trim()} · {auctionPlayers.length} players in pool
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-[var(--muted-foreground)]">Current bid</p>
                      <p className="sports-mono text-2xl font-bold text-[var(--primary)]">
                        {textOf(currentPlayer, 'currentBid', 'basePrice')}
                      </p>
                      <p className="sports-mono text-xs text-[var(--muted-foreground)]">
                        Base: {textOf(currentPlayer, 'basePrice')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
                    <select
                      aria-label="Team"
                      className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
                      value={teamId}
                      onChange={(e) => setTeamId(e.target.value)}
                    >
                      <option value="">Choose a team</option>
                      {auctionTeams.map((team) => <option key={String(team.id)} value={String(team.id)}>{textOf(team, 'teamName', 'name')}</option>)}
                    </select>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || !playerId || !teamId || nextBid <= 0}
                      onClick={() =>
                        void runAction('Submitted next bid.', () =>
                          ext.submitAuctionBid({
                            configId: Number(configId),
                            playerId,
                            teamId: Number(teamId),
                            bidAmount: nextBid,
                          }),
                        )
                      }
                    >
                      {nextBid > 0 ? `Bid ${nextBid}` : 'Bid'}
                    </Button>
                    <Button
                      size="sm"
                      disabled={busy || !playerId || !teamId}
                      onClick={() =>
                        void runAction('Player marked SOLD.', () =>
                          ext.markAuctionPlayerSold({ playerId, teamId: Number(teamId) }),
                        )
                      }
                    >
                      Mark sold
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || !playerId}
                      onClick={() => void runAction('Player passed.', () => ext.passAuctionPlayer(String(playerId)))}
                    >
                      Pass player
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busy}
                      onClick={() => void runAction('Last action undone.', () => ext.undoAuctionAction(configId.trim()))}
                    >
                      <SportsIcon name="undo" className="h-4 w-4" />
                      Undo
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Team purses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {auctionTeams.length === 0 ? (
                    <p className="text-xs text-[var(--muted-foreground)]">No teams loaded for this auction.</p>
                  ) : (
                    auctionTeams.map((t, idx) => (
                      <div
                        key={String(t.id ?? idx)}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[#F2F3FF] p-3 text-sm"
                      >
                        <span className="font-semibold text-[var(--foreground)]">{textOf(t, 'teamName', 'name')}</span>
                        <span className="sports-mono font-semibold text-[var(--primary)]">
                          {textOf(t, 'remainingPurse', 'budget')}
                        </span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {!loading && tab === 'subscriptions-waitlist' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Court subscriptions</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {subscriptions.length === 0 ? (
                <EmptyState title="No court subscriptions" description="Recurring member court passes appear here." />
              ) : (
                subscriptions.map((s, idx) => (
                  <div key={String(s.id ?? idx)} className="flex items-center justify-between rounded-lg border border-[var(--border)] p-3 text-sm">
                    <span className="font-medium">{textOf(s, 'courtName', 'planName')}</span>
                    <StatusPill tone="success">{textOf(s, 'status')}</StatusPill>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Slot waitlist queue</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {waitlist.length === 0 ? (
                <EmptyState title="Waitlist empty" description="Queued court slot requests appear here." />
              ) : (
                waitlist.map((w, idx) => (
                  <div key={String(w.id ?? idx)} className="flex items-center justify-between rounded-lg border border-[var(--border)] p-3 text-sm">
                    <span className="font-medium">{textOf(w, 'courtName', 'slot')}</span>
                    <StatusPill tone="warning">{textOf(w, 'status')}</StatusPill>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && tab === 'referees-sponsors' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Match officials &amp; referees</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {tournamentSelect}
                <Input placeholder="Referee name" value={refName} onChange={(e) => setRefName(e.target.value)} />
                <Button size="sm" variant="outline" disabled={busy || !refName.trim()} onClick={() => void findPeople()}>Find</Button>
                {people.length > 0 ? (
                  <select
                    aria-label="Referee"
                    className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
                    value={refereeId}
                    onChange={(e) => setRefereeId(e.target.value)}
                  >
                    <option value="">Choose a person</option>
                    {people.map((p) => <option key={String(p.id)} value={String(p.id)}>{textOf(p, 'fullName', 'name')}</option>)}
                  </select>
                ) : null}
                <Button
                  disabled={busy || !refereeId || !tournament}
                  onClick={() =>
                    void runAction('Referee added.', async () => {
                      await ext.createReferee({
                        refereeId: Number(refereeId),
                        eventId: Number(tournamentId),
                        eventType: 'TOURNAMENT',
                        sport: sportOf(tournament),
                        notes: textOf(people.find((p) => String(p.id) === refereeId) ?? {}, 'fullName', 'name'),
                      });
                      setRefName('');
                      setPeople([]);
                      setRefereeId('');
                    })
                  }
                >
                  Add referee
                </Button>
              </div>
              {referees.map((r, idx) => (
                <div key={String(r.id ?? idx)} className="flex items-center justify-between rounded-lg border border-[var(--border)] p-2.5 text-sm">
                  <span className="font-medium">{textOf(r, 'notes')} · {tournamentName(r.eventId)}</span>
                  <StatusPill tone="neutral">{r.confirmed ? 'Confirmed' : 'Waiting'}</StatusPill>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>League sponsors</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {tournamentSelect}
                <Input placeholder="Sponsor brand name" value={sponsorName} onChange={(e) => setSponsorName(e.target.value)} />
                <Button
                  disabled={busy || !sponsorName.trim() || !tournamentId}
                  onClick={() =>
                    void runAction('Sponsor registered.', async () => {
                      await ext.createSponsor({ sponsorName: sponsorName.trim(), tournamentId: Number(tournamentId), tier: 'GOLD' });
                      setSponsorName('');
                    })
                  }
                >
                  Add sponsor
                </Button>
              </div>
              {sponsors.map((sp, idx) => (
                <div key={String(sp.id ?? idx)} className="flex items-center justify-between rounded-lg border border-[var(--border)] p-2.5 text-sm">
                  <span className="font-medium">{textOf(sp, 'sponsorName', 'name')} · {tournamentName(sp.tournamentId)}</span>
                  <StatusPill tone="warning">{textOf(sp, 'tier')}</StatusPill>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && tab === 'merch-deposits' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Clubhouse merchandise</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {tournamentSelect}
                <Input placeholder="Merch item (e.g. Match Jersey)" value={merchName} onChange={(e) => setMerchName(e.target.value)} />
                <Input className="sports-mono w-32" type="number" placeholder="Price INR" value={merchPrice} onChange={(e) => setMerchPrice(e.target.value)} />
                <Button
                  disabled={busy || !merchName.trim() || !tournamentId || !(Number(merchPrice) > 0)}
                  onClick={() =>
                    void runAction('Merch item listed.', async () => {
                      await ext.createSportsMerchandise({ itemName: merchName.trim(), tournamentId: Number(tournamentId), price: Number(merchPrice) });
                      setMerchName('');
                      setMerchPrice('');
                    })
                  }
                >
                  Add item
                </Button>
              </div>
              {merchandise.map((m, idx) => (
                <div key={String(m.id ?? idx)} className="flex items-center justify-between rounded-lg border border-[var(--border)] p-2.5 text-sm">
                  <span className="font-medium">{textOf(m, 'itemName', 'name')}</span>
                  <span className="sports-mono rounded-full bg-[#EAEDFF] px-2.5 py-0.5 text-xs font-semibold text-[#434655]">
                    INR {textOf(m, 'price')}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Equipment &amp; court deposits</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {deposits.length === 0 ? (
                <EmptyState title="No held deposits" description="Active refundable equipment/tournament deposits appear here." />
              ) : (
                deposits.map((dep, idx) => (
                  <div key={String(dep.id ?? idx)} className="flex items-center justify-between rounded-lg border border-[var(--border)] p-3 text-sm">
                    <div>
                      <p className="font-semibold">{textOf(dep, 'memberName', 'reason')}</p>
                      <p className="sports-mono text-xs text-[var(--muted-foreground)]">
                        INR {textOf(dep, 'amount')} · {textOf(dep, 'status')}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void runAction('Deposit released.', () => ext.releaseSportsDeposit(String(dep.id ?? idx)))}
                    >
                      Release
                    </Button>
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
