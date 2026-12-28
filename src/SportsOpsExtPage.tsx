import { useCallback, useEffect, useState } from 'react';
import { createPortalModulesApi, type PortalRecord } from '@manacommunityapp/api-sdk';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Input, NotificationBanner, PageHeader, Spinner, StatCard } from '@manacommunityapp/ui-kit';
import { api } from './lib/api';

const ext = createPortalModulesApi(api);
type SportsTab = 'auction' | 'subscriptions-waitlist' | 'referees-sponsors' | 'merch-deposits';

function textOf(row: PortalRecord, ...keys: string[]): string {
  for (const key of keys) {
    const v = row[key];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
  }
  return '-';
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

  const [refName, setRefName] = useState('');
  const [sponsorName, setSponsorName] = useState('');
  const [merchName, setMerchName] = useState('');
  const [merchPrice, setMerchPrice] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    const activeConfigId = configId.trim();
    try {
      const [subRes, waitRes, refRes, sponRes, merchRes, depRes] = await Promise.allSettled([
        canManageAllSubscriptions ? ext.listAllCourtSubscriptions() : ext.listMyCourtSubscriptions(),
        ext.listMySportsWaitlist(),
        ext.listReferees(),
        ext.listSponsors(),
        ext.listSportsMerchandise(),
        ext.listSportsDeposits(),
      ]);
      if (subRes.status === 'fulfilled') setSubscriptions(subRes.value);
      if (waitRes.status === 'fulfilled') setWaitlist(waitRes.value);
      if (refRes.status === 'fulfilled') setReferees(refRes.value);
      if (sponRes.status === 'fulfilled') setSponsors(sponRes.value);
      if (merchRes.status === 'fulfilled') setMerchandise(merchRes.value);
      if (depRes.status === 'fulfilled') setDeposits(depRes.value);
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

  useEffect(() => { void loadAll(); }, [loadAll]);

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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live Player Auction, Court Subscriptions, Referees & Sponsors"
        description="Operate live league player auctions, manage recurring court subscriptions & waitlists, onboard referees & sponsors, and track merch & security deposits."
      />

      {notice && <NotificationBanner variant={notice.variant} onDismiss={() => setNotice(null)}>{notice.text}</NotificationBanner>}

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Auction Pool" value={auctionPlayers.length} helper={`Teams: ${auctionTeams.length}`} />
        <StatCard label="Court Subscriptions" value={subscriptions.length} helper={`Waitlist: ${waitlist.length}`} />
        <StatCard label="Referees & Sponsors" value={referees.length + sponsors.length} />
        <StatCard label="Security Deposits" value={deposits.length} helper={`Merch SKUs: ${merchandise.length}`} />
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['auction', 'Live Player Auction'],
            ['subscriptions-waitlist', 'Subscriptions & Waitlist'],
            ['referees-sponsors', 'Referees & Sponsors'],
            ['merch-deposits', 'Merchandise & Deposits'],
          ] as Array<[SportsTab, string]>
        ).map(([id, label]) => (
          <Button key={id} variant={tab === id ? 'primary' : 'outline'} size="sm" onClick={() => setTab(id)}>{label}</Button>
        ))}
      </div>

      {loading ? <div className="grid min-h-40 place-items-center"><Spinner label="Loading sports operations" /></div> : null}

      {!loading && tab === 'auction' && (
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>{configId.trim() ? `Active Auction Stage (Config #${configId.trim()})` : 'Active Auction Stage'}</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Input placeholder="Auction Config ID" value={configId} onChange={(e) => setConfigId(e.target.value)} className="max-w-40" />
                <Button size="sm" variant="outline" disabled={!configId.trim()} onClick={() => void loadAll()}>Load Auction</Button>
              </div>
              {!configId.trim() ? (
                <EmptyState title="No auction selected" description="Enter a live auction config ID above to view players, teams, and place bids." />
              ) : (
                <>
                  <p>On the Block: <strong>{textOf(currentPlayer, 'playerName', 'name')}</strong> · Base/Current: <strong>{textOf(currentPlayer, 'currentBid', 'basePrice')}</strong></p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" disabled={busy || !currentPlayer.id} onClick={() => void runAction('Submitted next bid.', () => ext.submitAuctionBid({ configId: Number(configId), playerId: currentPlayer.id, amount: Number(currentPlayer.currentBid ?? 100) + 50 }))}>Bid +50</Button>
                    <Button size="sm" disabled={busy || !currentPlayer.id} onClick={() => void runAction('Player marked SOLD.', () => ext.markAuctionPlayerSold({ configId: Number(configId), playerId: currentPlayer.id }))}>Mark Sold</Button>
                    <Button size="sm" variant="outline" disabled={busy || !currentPlayer.id} onClick={() => void runAction('Player passed.', () => ext.passAuctionPlayer(String(currentPlayer.id)))}>Pass</Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => void runAction('Last action undone.', () => ext.undoAuctionAction(configId.trim()))}>Undo Last</Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-3 md:grid-cols-2">
            {auctionTeams.map((t, idx) => (
              <Card key={String(t.id ?? idx)}><CardContent className="flex items-center justify-between p-4 text-sm">
                <span>{textOf(t, 'teamName', 'name')}</span>
                <Badge>Purse: {textOf(t, 'remainingPurse', 'budget')}</Badge>
              </CardContent></Card>
            ))}
          </div>
        </div>
      )}

      {!loading && tab === 'subscriptions-waitlist' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Court Subscriptions</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {subscriptions.length === 0 ? <EmptyState title="No court subscriptions" description="Recurring member court passes appear here." /> : subscriptions.map((s, idx) => (
                <div key={String(s.id ?? idx)} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                  <span>{textOf(s, 'courtName', 'planName')}</span>
                  <Badge variant="success">{textOf(s, 'status')}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Slot Waitlist Queue</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {waitlist.length === 0 ? <EmptyState title="Waitlist empty" description="Queued court slot requests appear here." /> : waitlist.map((w, idx) => (
                <div key={String(w.id ?? idx)} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                  <span>{textOf(w, 'courtName', 'slot')}</span>
                  <Badge>{textOf(w, 'status')}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && tab === 'referees-sponsors' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Match Officials & Referees</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input placeholder="Referee name" value={refName} onChange={(e) => setRefName(e.target.value)} />
                <Button disabled={busy || !refName.trim()} onClick={() => void runAction('Referee added.', async () => {
                  await ext.createReferee({ name: refName.trim(), sport: 'MULTI_SPORT' });
                  setRefName('');
                })}>Add Referee</Button>
              </div>
              {referees.map((r, idx) => (
                <div key={String(r.id ?? idx)} className="flex items-center justify-between rounded-lg border p-2.5 text-sm">
                  <span>{textOf(r, 'name', 'fullName')}</span>
                  <Badge>{textOf(r, 'sport', 'certification')}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>League Sponsors</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input placeholder="Sponsor brand name" value={sponsorName} onChange={(e) => setSponsorName(e.target.value)} />
                <Button disabled={busy || !sponsorName.trim()} onClick={() => void runAction('Sponsor registered.', async () => {
                  await ext.createSponsor({ name: sponsorName.trim(), tier: 'GOLD' });
                  setSponsorName('');
                })}>Add Sponsor</Button>
              </div>
              {sponsors.map((sp, idx) => (
                <div key={String(sp.id ?? idx)} className="flex items-center justify-between rounded-lg border p-2.5 text-sm">
                  <span>{textOf(sp, 'name', 'brandName')}</span>
                  <Badge variant="info">{textOf(sp, 'tier')}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && tab === 'merch-deposits' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Clubhouse Merchandise</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Input placeholder="Merch item (e.g. Match Jersey)" value={merchName} onChange={(e) => setMerchName(e.target.value)} />
                <Input type="number" placeholder="Price INR" value={merchPrice} onChange={(e) => setMerchPrice(e.target.value)} />
                <Button disabled={busy || !merchName.trim()} onClick={() => void runAction('Merch item listed.', async () => {
                  await ext.createSportsMerchandise({ name: merchName.trim(), price: Number(merchPrice) || 499 });
                  setMerchName(''); setMerchPrice('');
                })}>Add Item</Button>
              </div>
              {merchandise.map((m, idx) => (
                <div key={String(m.id ?? idx)} className="flex items-center justify-between rounded-lg border p-2.5 text-sm">
                  <span>{textOf(m, 'name', 'title')}</span>
                  <Badge>INR {textOf(m, 'price')}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Equipment & Court Deposits</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {deposits.length === 0 ? <EmptyState title="No held deposits" description="Active refundable equipment/tournament deposits appear here." /> : deposits.map((dep, idx) => (
                <div key={String(dep.id ?? idx)} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                  <div><p className="font-semibold">{textOf(dep, 'memberName', 'reason')}</p><p className="text-xs text-slate-500">INR {textOf(dep, 'amount')} · {textOf(dep, 'status')}</p></div>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => void runAction('Deposit released.', () => ext.releaseSportsDeposit(String(dep.id ?? idx)))}>Release</Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
