import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, CardContent, PageHeader, Spinner } from '@manacommunityapp/ui-kit';
import { api } from './lib/api';
import { liveStreams, type LiveStreamSummary } from './lib/liveStreams';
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
    setLoading(true); setError('');
    try {
      const [streams, page] = await Promise.all([
        liveStreams.liveNow('match'),
        canManage ? api.get<{ content: MatchRow[] }>('/sports/matches?size=50') : Promise.resolve({ content: [] }),
      ]);
      setLive(streams);
      setMatches(page.content.filter((match) => match.status !== 'COMPLETED' && match.status !== 'CANCELLED'));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Live streams could not be loaded.'); }
    finally { setLoading(false); }
  }, [canManage]);
  useEffect(() => { void refresh(); }, [refresh]);

  const close = () => { setOpen(null); void refresh(); };
  if (open?.mode === 'watch') return <LiveStreamViewer owner={{ kind: 'match', id: open.id }} onBack={close} />;
  if (open?.mode === 'manage') return <LiveStreamManager owner={{ kind: 'match', id: open.id }} name={open.name} onBack={close} />;

  return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><PageHeader title="Live streams" description="Watch matches that are being broadcast in your community." /><Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>Refresh</Button></div>
    {error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p> : null}
    {loading ? <Spinner label="Loading live streams" /> : null}
    {!loading && !error ? <>
      {live.length ? <div className="grid gap-4 lg:grid-cols-2">{live.map((stream) => <Card key={stream.id}><CardContent className="space-y-3 p-5 pt-5">
        <div className="flex items-start justify-between gap-3"><h2 className="font-semibold">{stream.title}</h2><Badge variant="danger">Live</Badge></div>
        <Button size="sm" onClick={() => setOpen({ mode: 'watch', id: stream.id, name: stream.title })}>Watch</Button>
      </CardContent></Card>)}</div> : <Card><CardContent className="p-5 pt-5 text-sm text-slate-600">No match is being broadcast right now.</CardContent></Card>}
      {canManage ? <Card><CardContent className="space-y-3 p-5 pt-5">
        <h2 className="font-semibold">Set up a broadcast</h2>
        {matches.length ? <ul className="divide-y">{matches.map((match) => <li key={match.matchId} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div><p className="font-medium">{matchName(match)}</p><p className="text-sm text-slate-600">{[match.roundName, match.scheduledAt ? new Date(match.scheduledAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : null].filter(Boolean).join(' · ')}</p></div>
          <Button size="sm" variant="outline" onClick={() => setOpen({ mode: 'manage', id: match.matchId, name: matchName(match) })}>Manage stream</Button>
        </li>)}</ul> : <p className="text-sm text-slate-600">There are no upcoming or live matches.</p>}
      </CardContent></Card> : null}
    </> : null}
  </div>;
}
