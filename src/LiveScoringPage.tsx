import { useState, type FormEvent } from 'react';
import { createHubApi } from '@manacommunityapp/api-sdk';
import type { LiveMatchState } from '@manacommunityapp/types';
import { Button, Card, CardContent, EmptyState, Input, NotificationBanner, PageHeader, cn } from '@manacommunityapp/ui-kit';
import { api } from './lib/api';
import { SportsIcon, StatusPill } from './components/SportsUi';

const hubApi = createHubApi(api);
const QUICK_RUNS = ['0', '1', '2', '4', '6'];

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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          title="Live match scoring"
          description="Load an active match and record ball-by-ball or point-by-point commentary."
        />
        <form className="flex items-end gap-2" onSubmit={loadMatch}>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-[var(--foreground)]">Match ID</span>
            <Input
              className="sports-mono w-36"
              type="number"
              min={1}
              placeholder="Match ID"
              value={matchIdInput}
              onChange={(e) => setMatchIdInput(e.target.value)}
            />
          </label>
          <Button type="submit" variant="outline" disabled={busy}>
            {busy ? 'Loading…' : 'Load match'}
          </Button>
        </form>
      </div>

      {error ? <NotificationBanner variant="error">{error}</NotificationBanner> : null}
      {notice ? <NotificationBanner variant="success">{notice}</NotificationBanner> : null}

      {state ? (
        <Card>
          <CardContent className="space-y-4 p-5 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusPill tone="success" dot>
                  {state.status || 'LIVE'}
                </StatusPill>
                <span className="sports-mono text-xs font-medium text-[var(--muted-foreground)]">
                  Match #{matchIdInput}
                </span>
              </div>
              <span className="sports-mono text-xs font-medium text-[var(--muted-foreground)]">
                Overs / Period: {state.overs || '0.0'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-4 md:grid-cols-2">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-[#004AC6]/30 bg-[#FEF3C7]/35 p-4">
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground)]">{state.teamAName || 'Team A'}</p>
                  <p className="text-xs font-semibold text-[#004AC6]">Primary side</p>
                </div>
                <p className="sports-mono text-2xl font-bold text-[var(--foreground)]">{state.teamAScore || '0/0'}</p>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-lg border border-[var(--border)] bg-[#F2F3FF] p-4">
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground)]">{state.teamBName || 'Team B'}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">Opponent side</p>
                </div>
                <p className="sports-mono text-2xl font-bold text-[var(--muted-foreground)]">{state.teamBScore || '0/0'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          title="No match loaded"
          description="Enter a match ID above and select Load match to inspect the live scoreboard."
        />
      )}

      {canScore ? (
        <Card className="border-2 border-[#004AC6]/40">
          <CardContent className="space-y-4 p-5 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[var(--foreground)]">Scorer console</h2>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Select innings, runs or wicket, and optional commentary before recording.
                </p>
              </div>
              <Button type="button" size="sm" variant="danger" disabled={busy} onClick={() => void undo()}>
                <SportsIcon name="undo" className="h-4 w-4" />
                Undo last event
              </Button>
            </div>

            <form className="space-y-4" onSubmit={submitBall}>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[var(--foreground)]">
                  Innings
                  <Input
                    className="sports-mono"
                    type="number"
                    min={1}
                    value={innings}
                    onChange={(e) => setInnings(e.target.value)}
                  />
                </label>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-[var(--foreground)]">Runs / points</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {QUICK_RUNS.map((val) => {
                      const active = runs === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setRuns(val)}
                          className={cn(
                            'sports-mono min-h-10 min-w-10 rounded-lg border px-3 text-sm font-semibold transition-colors',
                            active
                              ? 'border-2 border-[#004AC6] bg-[#FEF3C7] text-[#684000]'
                              : 'border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]',
                          )}
                        >
                          {val}
                        </button>
                      );
                    })}
                    <Input
                      aria-label="Custom runs or points"
                      className="sports-mono w-20"
                      type="number"
                      min={0}
                      value={runs}
                      onChange={(e) => setRuns(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-[var(--foreground)]">Wicket / out</span>
                  <button
                    type="button"
                    aria-pressed={isWicket}
                    onClick={() => setIsWicket((prev) => !prev)}
                    className={cn(
                      'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors',
                      isWicket
                        ? 'border-[#BA1A1A] bg-[#FFDAD6] text-[#93000A]'
                        : 'border-[#BA1A1A]/40 bg-[#FFDAD6]/35 text-[#93000A] hover:bg-[#FFDAD6]/70',
                    )}
                  >
                    <SportsIcon name="scoreboard" className="h-4 w-4" />
                    {isWicket ? 'Wicket marked' : 'Mark wicket'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <label className="flex min-w-60 flex-1 flex-col gap-1.5 text-xs font-semibold text-[var(--foreground)]">
                  Optional commentary
                  <Input
                    placeholder="e.g. Driven through extra cover for four"
                    value={commentary}
                    onChange={(e) => setCommentary(e.target.value)}
                  />
                </label>
                <Button type="submit" disabled={busy}>
                  <SportsIcon name="check" className="h-4 w-4" />
                  Record event
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
