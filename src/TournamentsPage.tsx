import { useCallback, useEffect, useState } from 'react';
import { Button, Card, CardContent, PageHeader, Spinner } from '@manacommunityapp/ui-kit';
import { createSportsPortalApi, type SportsTournamentSummary } from '@manacommunityapp/api-sdk';
import { api } from './lib/api';

const sports = createSportsPortalApi(api);

export default function TournamentsPage() {
  const [rows, setRows] = useState<SportsTournamentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { setRows(await sports.getCommunityTournaments()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load tournaments.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><PageHeader title="Community tournaments" description="Browse tournaments and their sports events in your active community." /><Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>Refresh</Button></div>
    {error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p> : null}
    {loading ? <Spinner label="Loading tournaments" /> : !error && !rows.length ? <Card><CardContent className="p-5 text-sm text-slate-600">No tournaments are listed for this community.</CardContent></Card> : null}
    {!loading && !error ? <div className="grid gap-4 lg:grid-cols-2">{rows.map((row) => <Card key={row.id}><CardContent className="space-y-3 p-5">
      <div className="flex items-start justify-between gap-3"><h2 className="font-semibold">{row.name}</h2><span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{row.registrationStatus || 'Scheduled'}</span></div>
      <p className="text-sm text-slate-600">{row.eventDateStart || 'Date pending'}{row.eventDateEnd ? ` to ${row.eventDateEnd}` : ''}</p>
      {row.description ? <p className="text-sm text-slate-600">{row.description}</p> : null}
      <Button variant="outline" size="sm" onClick={() => setSelected(selected === row.id ? null : row.id)}>{selected === row.id ? 'Hide events' : 'View events'}</Button>
      {selected === row.id ? <ul className="divide-y border-t">{(row.sportsEvents || []).length ? row.sportsEvents!.map((event) => <li key={event.id} className="py-3"><div className="font-medium">{event.name}</div><div className="text-sm text-slate-600">{[event.sport?.name, event.venue?.name, event.eventDateStart, event.status].filter(Boolean).join(' · ')}</div><div className="text-xs text-slate-500">Registered {event.registeredCount ?? '—'} / {event.maxParticipants ?? '—'}</div></li>) : <li className="py-3 text-sm text-slate-600">No sports events listed.</li>}</ul> : null}
    </CardContent></Card>)}</div> : null}
  </div>;
}
