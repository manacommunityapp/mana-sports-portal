import { useEffect, useState } from 'react';
import { Card, CardContent, PageHeader, Spinner } from '@manacommunityapp/ui-kit';
import { createSportsPortalApi, type KarateAttendanceSummary, type KarateBatchSummary, type KarateProgramSummary } from '@manacommunityapp/api-sdk';
import { api } from './lib/api';

const sports = createSportsPortalApi(api);

export default function AttendancePage() {
  const [programs, setPrograms] = useState<KarateProgramSummary[]>([]);
  const [batches, setBatches] = useState<KarateBatchSummary[]>([]);
  const [programId, setProgramId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [attendance, setAttendance] = useState<KarateAttendanceSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    sports.getKaratePrograms().then((rows) => { if (active) setPrograms(rows); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load programs.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    setBatches([]); setBatchId(''); setAttendance(null);
    if (!programId) return;
    let active = true;
    setLoading(true); setError('');
    sports.getKarateBatches(Number(programId)).then((rows) => { if (active) setBatches(rows); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load batches.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [programId]);
  useEffect(() => {
    setAttendance(null);
    if (!batchId) return;
    let active = true;
    setLoading(true); setError('');
    sports.getKarateAttendance(Number(batchId)).then((row) => { if (active) setAttendance(row); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load attendance.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [batchId]);

  return <div className="space-y-5">
    <PageHeader title="Karate attendance" description="Review attendance for a community program and batch. Access requires sports management permission." />
    <Card><CardContent className="flex flex-wrap gap-4 p-5">
      <label className="space-y-1 text-sm">Program<select className="block rounded-lg border p-2" value={programId} onChange={(e) => setProgramId(e.target.value)}><option value="">Select program</option>{programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="space-y-1 text-sm">Batch<select className="block rounded-lg border p-2" disabled={!programId || loading} value={batchId} onChange={(e) => setBatchId(e.target.value)}><option value="">Select batch</option>{batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
    </CardContent></Card>
    {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    {loading ? <Spinner label="Loading attendance information" /> : null}
    {attendance ? <Card><CardContent className="overflow-x-auto p-5">
      <h2 className="mb-3 font-semibold">{attendance.batchName} · {attendance.totalEnrolled} enrolled</h2>
      <table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-2">Player</th><th className="p-2">Classes</th><th className="p-2">Attendance</th><th className="p-2">Status</th></tr></thead>
      <tbody>{attendance.enrollees.map((row) => <tr key={row.userId} className="border-b"><td className="p-2">{row.userName}</td><td className="p-2">{row.classesAttended}/{row.totalClasses}</td><td className="p-2">{row.attendancePct}%</td><td className="p-2">{row.lowAttendanceAlert ? 'Low attendance' : 'On track'}</td></tr>)}</tbody></table>
    </CardContent></Card> : null}
  </div>;
}
