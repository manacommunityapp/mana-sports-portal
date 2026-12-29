import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, CardContent, PageHeader, Spinner } from '@manacommunityapp/ui-kit';
import { createAutomationApi, createSportsPortalApi, type AutomationFixtureScheduleResult, type SportsTournamentSummary } from '@manacommunityapp/api-sdk';
import { api } from './lib/api';

const sports = createSportsPortalApi(api);
const automationApi = createAutomationApi();

export default function TournamentsPage() {
  const [rows, setRows] = useState<SportsTournamentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [aiSchedules, setAiSchedules] = useState<Record<number, AutomationFixtureScheduleResult & { byAi: boolean }>>({});
  const [aiBusyId, setAiBusyId] = useState<number | null>(null);
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { setRows(await sports.getCommunityTournaments()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load tournaments.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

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

  return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><PageHeader title="Community tournaments" description="Browse tournaments and their sports events in your active community." /><Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>Refresh</Button></div>
    {error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p> : null}
    {loading ? <Spinner label="Loading tournaments" /> : !error && !rows.length ? <Card><CardContent className="p-5 text-sm text-slate-600">No tournaments are listed for this community.</CardContent></Card> : null}
    {!loading && !error ? <div className="grid gap-4 lg:grid-cols-2">{rows.map((row) => <Card key={row.id}><CardContent className="space-y-3 p-5">
      <div className="flex items-start justify-between gap-3"><h2 className="font-semibold">{row.name}</h2><span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{row.registrationStatus || 'Scheduled'}</span></div>
      <p className="text-sm text-slate-600">{row.eventDateStart || 'Date pending'}{row.eventDateEnd ? ` to ${row.eventDateEnd}` : ''}</p>
      {row.description ? <p className="text-sm text-slate-600">{row.description}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setSelected(selected === row.id ? null : row.id)}>{selected === row.id ? 'Hide events' : 'View events'}</Button>
        <Button variant="outline" size="sm" disabled={aiBusyId === row.id} onClick={() => void generateFixtures(row)}>{aiBusyId === row.id ? 'Scheduling…' : 'AI Auto-Schedule Fixtures'}</Button>
      </div>
      {aiSchedules[row.id] ? <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950 space-y-1.5">
        <div className="flex items-center justify-between font-semibold"><span>{aiSchedules[row.id].byAi ? 'AI Fixture Plan' : 'Rough outline (AI is not available)'} · {aiSchedules[row.id].format}</span><Badge variant="success">{aiSchedules[row.id].totalRounds} rounds (~{aiSchedules[row.id].estimatedDurationHours}h)</Badge></div>
        {aiSchedules[row.id].rounds.map((r) => <div key={r.round}>{r.label}: {r.matchesCount} matches · {r.slotHint}</div>)}
      </div> : null}
      {selected === row.id ? <ul className="divide-y border-t">{(row.sportsEvents || []).length ? row.sportsEvents!.map((event) => <li key={event.id} className="py-3"><div className="font-medium">{event.name}</div><div className="text-sm text-slate-600">{[event.sport?.name, event.venue?.name, event.eventDateStart, event.status].filter(Boolean).join(' · ')}</div><div className="text-xs text-slate-500">Registered {event.registeredCount ?? '—'} / {event.maxParticipants ?? '—'}</div></li>) : <li className="py-3 text-sm text-slate-600">No sports events listed.</li>}</ul> : null}
    </CardContent></Card>)}</div> : null}
  </div>;
}
