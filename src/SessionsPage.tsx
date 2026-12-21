import { useCallback, useEffect, useState } from 'react';
import { Button, Card, CardContent, PageHeader, Spinner } from '@manacommunityapp/ui-kit';
import { createSportsPortalApi, type SportsTrainerSlot } from '@manacommunityapp/api-sdk';
import { api } from './lib/api';

const sports = createSportsPortalApi(api);

export default function SessionsPage() {
  const [date, setDate] = useState('');
  const [sport, setSport] = useState('');
  const [rows, setRows] = useState<SportsTrainerSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { setRows(await sports.getCommunitySessions(date || undefined, sport.trim() || undefined)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load sessions.'); }
    finally { setLoading(false); }
  }, [date, sport]);
  useEffect(() => { void refresh(); }, [refresh]);
  return <div className="space-y-5">
    <PageHeader title="Community training sessions" description="Open trainer slots in your active community." />
    <Card><CardContent className="flex flex-wrap items-end gap-3 p-4">
      <label className="space-y-1 text-sm">Date<input className="block rounded-lg border p-2" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <label className="space-y-1 text-sm">Sport<input className="block rounded-lg border p-2" value={sport} onChange={(e) => setSport(e.target.value)} placeholder="All sports" /></label>
      <Button variant="outline" onClick={() => void refresh()} disabled={loading}>Refresh</Button>
    </CardContent></Card>
    {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    {loading ? <Spinner label="Loading sessions" /> : !error && !rows.length ? <p className="text-sm text-slate-600">No open sessions match these filters.</p> : null}
    {!loading && !error ? <div className="grid gap-4 md:grid-cols-2">{rows.map((row) => <Card key={row.id}><CardContent className="space-y-2 p-5">
      <h2 className="font-semibold">{row.sport || 'Training'} · {row.trainerName || 'Trainer'}</h2>
      <p className="text-sm text-slate-600">{row.slotDate} · {row.startTime}–{row.endTime}</p>
      <p className="text-sm text-slate-600">{row.venueName || 'Venue pending'} · {row.slotType || 'Session'}</p>
      <p className="text-xs text-slate-500">Booked {row.bookedCount ?? '—'}/{row.maxCapacity ?? '—'}</p>
    </CardContent></Card>)}</div> : null}
  </div>;
}
