import { useEffect, useState, type FormEvent } from 'react';
import { Badge, Button, Card, CardContent, Input, PageHeader, Spinner } from '@manacommunityapp/ui-kit';
import { createSportsPortalApi, type KarateBatchSummary, type KarateProgramSummary } from '@manacommunityapp/api-sdk';
import { api } from './lib/api';

const sports = createSportsPortalApi(api);
const karatePath = '/sports/karate';

type Belt = { id: number; name: string };
type Exam = { id: number; examTitle: string; examDate: string; targetBelt: Belt | null; notes: string | null; status: string };

export default function KarateExamsPage() {
  const [programs, setPrograms] = useState<KarateProgramSummary[]>([]);
  const [belts, setBelts] = useState<Belt[]>([]);
  const [programId, setProgramId] = useState('');
  const [batches, setBatches] = useState<KarateBatchSummary[]>([]);
  const [batchId, setBatchId] = useState('');
  const [exams, setExams] = useState<Exam[]>([]);
  const [title, setTitle] = useState('');
  const [examDate, setExamDate] = useState('');
  const [beltId, setBeltId] = useState('');
  const [notes, setNotes] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [batchLoading, setBatchLoading] = useState(false);
  const [examLoading, setExamLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([sports.getKaratePrograms(), api.get<Belt[]>(`${karatePath}/belts`)])
      .then(([programList, beltList]) => {
        if (active) { setPrograms(programList); setBelts(beltList); }
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load karate programs and belts.');
      })
      .finally(() => { if (active) setInitialLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setBatches([]);
    setBatchId('');
    setExams([]);
    if (!programId) { setBatchLoading(false); return; }
    let active = true;
    setBatchLoading(true);
    setError('');
    sports.getKarateBatches(Number(programId))
      .then((rows) => { if (active) setBatches(rows); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load batches.'); })
      .finally(() => { if (active) setBatchLoading(false); });
    return () => { active = false; };
  }, [programId]);

  useEffect(() => {
    setExams([]);
    if (!batchId) { setExamLoading(false); return; }
    let active = true;
    setExamLoading(true);
    setError('');
    api.get<Exam[]>(`${karatePath}/batches/${batchId}/exams`)
      .then((rows) => { if (active) setExams(rows); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load exams.'); })
      .finally(() => { if (active) setExamLoading(false); });
    return () => { active = false; };
  }, [batchId, refresh]);

  async function createExam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!batchId || !title.trim() || !examDate || !beltId) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api.post<Exam>(`${karatePath}/batches/${batchId}/exams`, {
        examTitle: title.trim(),
        examDate,
        targetBeltId: Number(beltId),
        notes: notes.trim() || null,
      });
      setTitle('');
      setExamDate('');
      setBeltId('');
      setNotes('');
      setNotice('Grading exam created.');
      setRefresh((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the grading exam.');
    } finally {
      setSaving(false);
    }
  }

  return <div className="space-y-5">
    <PageHeader title="Karate grading exams" description="Schedule belt grading exams for karate batches in your community." />
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    <Card><CardContent className="grid gap-4 p-5 sm:grid-cols-2">
      {initialLoading ? <Spinner label="Loading karate programs" /> : <>
        <label className="space-y-1 text-sm">Program<select className="block h-10 w-full rounded-lg border border-slate-300 bg-white px-3" value={programId} disabled={saving} onChange={(event) => { setProgramId(event.target.value); setNotice(''); }}><option value="">Select program</option>{programs.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}</select></label>
        <label className="space-y-1 text-sm">Batch<select className="block h-10 w-full rounded-lg border border-slate-300 bg-white px-3" disabled={!programId || batchLoading || saving} value={batchId} onChange={(event) => { setBatchId(event.target.value); setNotice(''); }}><option value="">Select batch</option>{batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.name}</option>)}</select></label>
      </>}
    </CardContent></Card>
    {batchId && <>
      <Card><CardContent className="space-y-4 p-5">
        <h2 className="font-semibold">Schedule exam</h2>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => void createExam(event)}>
          <label className="space-y-1 text-sm">Exam title<Input required maxLength={150} value={title} disabled={saving} onChange={(event) => setTitle(event.target.value)} /></label>
          <label className="space-y-1 text-sm">Exam date<Input type="date" required value={examDate} disabled={saving} onChange={(event) => setExamDate(event.target.value)} /></label>
          <label className="space-y-1 text-sm">Target belt<select className="block h-10 w-full rounded-lg border border-slate-300 bg-white px-3" required value={beltId} disabled={saving} onChange={(event) => setBeltId(event.target.value)}><option value="">Select belt</option>{belts.map((belt) => <option key={belt.id} value={belt.id}>{belt.name}</option>)}</select></label>
          <label className="space-y-1 text-sm">Notes (optional)<Input maxLength={500} value={notes} disabled={saving} onChange={(event) => setNotes(event.target.value)} /></label>
          <div><Button type="submit" disabled={saving || !title.trim() || !examDate || !beltId}>{saving ? 'Scheduling…' : 'Schedule exam'}</Button></div>
        </form>
      </CardContent></Card>
      <Card><CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Grading exams</h2><Button variant="outline" size="sm" disabled={saving || examLoading} onClick={() => setRefresh((value) => value + 1)}>Refresh</Button></div>
        {examLoading ? <Spinner label="Loading grading exams" /> : exams.length === 0 ? <p className="text-sm text-slate-500">No grading exams found.</p> : exams.map((exam) => <article key={exam.id} className="flex flex-wrap items-start justify-between gap-3 border-t border-slate-200 pt-3">
          <div className="space-y-1"><h3 className="font-medium">{exam.examTitle}</h3><p className="text-sm text-slate-600">{exam.examDate} · {exam.targetBelt?.name || 'Target belt unavailable'}</p>{exam.notes && <p className="text-sm">{exam.notes}</p>}</div>
          <Badge variant={exam.status === 'COMPLETED' ? 'success' : 'info'}>{exam.status.replaceAll('_', ' ')}</Badge>
        </article>)}
      </CardContent></Card>
    </>}
  </div>;
}
