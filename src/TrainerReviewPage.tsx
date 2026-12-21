import { useCallback, useEffect, useState } from 'react';
import { Button, Card, CardContent, Input, PageHeader, Spinner } from '@manacommunityapp/ui-kit';
import { createSportsPortalApi, type SportsTrainerApplication, type SportsTrainerReviewStatus } from '@manacommunityapp/api-sdk';
import { api } from './lib/api';

const sports = createSportsPortalApi(api);

export default function TrainerReviewPage() {
  const [rows, setRows] = useState<SportsTrainerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { setRows(await sports.getTrainerApplications()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load trainer applications.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  async function review(row: SportsTrainerApplication, status: SportsTrainerReviewStatus, reason?: string) {
    if (status === 'APPROVED' && !window.confirm(`Approve ${row.fullName}?`)) return;
    setBusyId(row.id); setError('');
    try {
      await sports.reviewTrainer(row.id, status, reason);
      setRejectingId(null); setRejectionReason('');
      await refresh();
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update trainer status.'); }
    finally { setBusyId(null); }
  }
  return <div className="space-y-5">
    <div className="flex items-center justify-between gap-3"><PageHeader title="Trainer applications" description="Review trainer applications for your active community." /><Button variant="outline" size="sm" disabled={loading} onClick={() => void refresh()}>Refresh</Button></div>
    {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    {loading ? <Spinner label="Loading applications" /> : !error && !rows.length ? <p className="text-sm text-slate-600">No trainer applications found.</p> : null}
    {!loading && !error ? <div className="grid gap-4 md:grid-cols-2">{rows.map((row) => <Card key={row.id}><CardContent className="space-y-3 p-5">
      <h2 className="font-semibold">{row.fullName}</h2>
      <p className="text-sm text-slate-600">{[row.sport, row.certBody, row.certYear].filter(Boolean).join(' · ') || 'Certification details unavailable'}</p>
      <p className="text-sm text-slate-600">{row.bio || 'No biography provided.'}</p>
      <p className="text-xs text-slate-500">{row.experienceYears ?? '—'} years experience · {row.status || 'Pending'}</p>
      {row.status === 'PENDING' ? rejectingId === row.id ? <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); const reason = rejectionReason.trim(); if (reason) void review(row, 'REJECTED', reason); }}>
        <label className="block space-y-1 text-sm font-medium">Reason for rejection<Input required maxLength={1000} value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} placeholder="Explain what the applicant needs to address" /></label>
        <div className="flex gap-2"><Button size="sm" variant="danger" type="submit" disabled={busyId === row.id || !rejectionReason.trim()}>{busyId === row.id ? 'Saving…' : 'Submit rejection'}</Button><Button size="sm" type="button" variant="outline" onClick={() => { setRejectingId(null); setRejectionReason(''); }}>Cancel</Button></div>
      </form> : <div className="flex gap-2"><Button size="sm" disabled={busyId === row.id} onClick={() => void review(row, 'APPROVED')}>Approve</Button><Button size="sm" variant="outline" disabled={busyId === row.id} onClick={() => { setRejectingId(row.id); setRejectionReason(''); }}>Reject</Button></div> : null}
    </CardContent></Card>)}</div> : null}
  </div>;
}
