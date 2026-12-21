import { useCallback, useEffect, useState } from 'react';
import { Button, Card, CardContent, PageHeader, Spinner } from '@manacommunityapp/ui-kit';
import { createSportsPortalApi, type SportsBatchSummary, type SportsCoachSummary } from '@manacommunityapp/api-sdk';
import { api } from './lib/api';

const sports = createSportsPortalApi(api);

export default function CoachingPage({ view }: { view: 'coaches' | 'batches' }) {
  const [coaches, setCoaches] = useState<SportsCoachSummary[]>([]);
  const [batches, setBatches] = useState<SportsBatchSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try {
      if (view === 'coaches') setCoaches(await sports.getCoaches());
      else setBatches(await sports.getBatches());
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load coaching information.'); }
    finally { setLoading(false); }
  }, [view]);
  useEffect(() => { void refresh(); }, [refresh]);

  return <div className="space-y-5">
    <div className="flex items-center justify-between gap-3"><PageHeader title={view === 'coaches' ? 'Coaches' : 'Academy batches'} description="Active coaching directory across the sports platform." /><Button size="sm" variant="outline" disabled={loading} onClick={() => void refresh()}>Refresh</Button></div>
    {error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p> : null}
    {loading ? <Spinner label="Loading coaching directory" /> : null}
    {!loading && !error && view === 'coaches' ? <div className="grid gap-4 md:grid-cols-2">{coaches.length ? coaches.map((coach) => <Card key={coach.id}><CardContent className="space-y-2 p-5"><h2 className="font-semibold">{coach.name}</h2><p className="text-sm text-slate-600">{coach.bio || 'No biography provided.'}</p><p className="text-xs text-slate-500">{coach.experienceYears ?? '—'} years experience · Rating {coach.rating ?? '—'} ({coach.reviewCount ?? 0} reviews)</p></CardContent></Card>) : <p className="text-sm text-slate-600">No active coaches found.</p>}</div> : null}
    {!loading && !error && view === 'batches' ? <div className="grid gap-4 md:grid-cols-2">{batches.length ? batches.map((batch) => <Card key={batch.id}><CardContent className="space-y-2 p-5"><h2 className="font-semibold">{batch.name}</h2><p className="text-sm text-slate-600">{[batch.sport, batch.skillLevel, batch.ageGroup].filter(Boolean).join(' · ')}</p><p className="text-sm text-slate-600">{batch.coachName || 'Coach pending'} · {batch.venueName || 'Venue pending'}</p><p className="text-xs text-slate-500">{batch.startTime || '—'}–{batch.endTime || '—'} · Enrolled {batch.currentEnrolled ?? '—'}/{batch.maxCapacity ?? '—'}</p></CardContent></Card>) : <p className="text-sm text-slate-600">No active batches found.</p>}</div> : null}
  </div>;
}
