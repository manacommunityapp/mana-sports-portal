import { useState, type FormEvent } from 'react';
import { createHubApi } from '@manacommunityapp/api-sdk';
import type { LiveMatchState } from '@manacommunityapp/types';
import { Badge, Button, Card, CardContent, Input, NotificationBanner, PageHeader, StatCard } from '@manacommunityapp/ui-kit';
import { api } from './lib/api';

const hubApi = createHubApi(api);

export default function LiveScoringPage({ canScore }: { canScore: boolean }) {
  const [matchIdInput, setMatchIdInput] = useState('1');
  const [state, setState] = useState<LiveMatchState | null>(null);
  const [runs, setRuns] = useState('1');
  const [innings, setInnings] = useState('1');
  const [isWicket, setIsWicket] = useState(false);
  const [commentary, setCommentary] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadMatch(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const id = Number(matchIdInput);
    if (!Number.isFinite(id) || id <= 0) return;
    setBusy(true);
    setError('');
    try {
      setState(await hubApi.getLiveMatchState(id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to fetch live match state.');
    } finally {
      setBusy(false);
    }
  }

  async function submitBall(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const matchId = Number(matchIdInput);
    if (!Number.isFinite(matchId) || matchId <= 0) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await hubApi.recordBallEvent({
        matchId,
        inningsNumber: Number(innings) || 1,
        runsScored: Number(runs) || 0,
        isWicket,
        commentary: commentary.trim() || undefined,
        expectedVersion: state?.version ?? undefined,
      });
      setCommentary('');
      setIsWicket(false);
      setNotice('Score event recorded.');
      setState(await hubApi.getLiveMatchState(matchId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not record score event.');
    } finally {
      setBusy(false);
    }
  }

  async function undo() {
    const matchId = Number(matchIdInput);
    if (!Number.isFinite(matchId) || matchId <= 0) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await hubApi.undoLastBall(matchId, Number(innings) || 1);
      setNotice('Last scoring event undone.');
      setState(await hubApi.getLiveMatchState(matchId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Undo failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Live Match Scoring" description="View live scorecards and record ball-by-ball / point-by-point match events." />

      <form className="flex flex-wrap items-center gap-2" onSubmit={loadMatch}>
        <Input className="w-44" type="number" min={1} placeholder="Match ID" value={matchIdInput} onChange={(e) => setMatchIdInput(e.target.value)} />
        <Button type="submit" size="sm" disabled={busy}>{busy ? 'Loading…' : 'Load live match'}</Button>
      </form>

      {error ? <NotificationBanner variant="error">{error}</NotificationBanner> : null}
      {notice ? <NotificationBanner variant="success">{notice}</NotificationBanner> : null}

      {state ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label={state.teamAName || 'Team A'} value={state.teamAScore || '0/0'} />
          <StatCard label={state.teamBName || 'Team B'} value={state.teamBScore || '0/0'} />
          <StatCard label="Overs / Period" value={state.overs || '0.0'} />
          <Card><CardContent className="space-y-1 p-4"><div className="text-xs text-slate-500">Status</div><Badge variant="success">{state.status || 'LIVE'}</Badge></CardContent></Card>
        </div>
      ) : null}

      {canScore ? (
        <Card>
          <CardContent className="space-y-3 p-5">
            <h2 className="font-semibold">Scorer console</h2>
            <form className="space-y-3" onSubmit={submitBall}>
              <div className="flex flex-wrap gap-3">
                <label className="text-sm">Innings
                  <Input className="mt-1 w-24" type="number" min={1} value={innings} onChange={(e) => setInnings(e.target.value)} />
                </label>
                <label className="text-sm">Runs / Points
                  <Input className="mt-1 w-24" type="number" min={0} value={runs} onChange={(e) => setRuns(e.target.value)} />
                </label>
                <label className="flex items-center gap-2 pt-6 text-sm">
                  <input type="checkbox" checked={isWicket} onChange={(e) => setIsWicket(e.target.checked)} /> Wicket / Out
                </label>
              </div>
              <Input placeholder="Optional ball commentary" value={commentary} onChange={(e) => setCommentary(e.target.value)} />
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={busy}>Record event</Button>
                <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void undo()}>Undo last</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
