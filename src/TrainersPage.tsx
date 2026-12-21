import { useCallback, useEffect, useState } from 'react';
import { Button, Card, CardContent, PageHeader, Spinner } from '@manacommunityapp/ui-kit';
import { createSportsPortalApi, type CommunitySportsTrainer } from '@manacommunityapp/api-sdk';
import { api } from './lib/api';

const sports = createSportsPortalApi(api);

export default function TrainersPage() {
  const [rows, setRows] = useState<CommunitySportsTrainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { setRows(await sports.getCommunityTrainers()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load trainers.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  return <div className="space-y-5">
    <div className="flex items-center justify-between gap-3"><PageHeader title="Community trainers" description="Approved trainers in your active community." /><Button size="sm" variant="outline" disabled={loading} onClick={() => void refresh()}>Refresh</Button></div>
    {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    {loading ? <Spinner label="Loading trainers" /> : !error && !rows.length ? <p className="text-sm text-slate-600">No approved trainers found.</p> : null}
    {!loading && !error ? <div className="grid gap-4 md:grid-cols-2">{rows.map((row) => <Card key={row.id}><CardContent className="space-y-2 p-5">
      <h2 className="font-semibold">{row.fullName}</h2>
      <p className="text-sm text-slate-600">{[row.sport, row.ageGroupsCoached].filter(Boolean).join(' · ') || 'Sport not specified'}</p>
      {row.bio ? <p className="text-sm text-slate-600">{row.bio}</p> : null}
      <p className="text-xs text-slate-500">{row.experienceYears ?? '—'} years experience · {row.status || 'Approved'}</p>
    </CardContent></Card>)}</div> : null}
  </div>;
}
