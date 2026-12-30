import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button, Card, CardContent, Input, NotificationBanner, PageHeader, Spinner, cn } from '@manacommunityapp/ui-kit';
import { liveStreams, playerUrl, type LiveStream, type StreamOwner } from './lib/liveStreams';
import { SportsIcon, StatusPill } from './components/SportsUi';

const REFRESH_MS = 15_000;

export function useLiveStream({ kind, id }: StreamOwner) {
  const [stream, setStream] = useState<LiveStream | null>(null);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try {
      setStream(await liveStreams.get({ kind, id }));
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The stream could not be loaded.');
    }
  }, [kind, id]);
  useEffect(() => {
    setStream(null);
    void refresh();
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);
  return { stream, setStream, error, refresh };
}

export default function LiveStreamViewer({ owner, onBack }: { owner: StreamOwner; onBack(): void }) {
  const { stream, setStream, error, refresh } = useLiveStream(owner);
  const [chosenId, setChosenId] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');

  const camera = stream?.cameras.find((item) => item.id === chosenId)
    ?? stream?.cameras.find((item) => item.active)
    ?? stream?.cameras[0];
  const src = camera ? playerUrl(camera.embedUrl, window.location.hostname) : null;

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setChatError('');
    try {
      setStream(await liveStreams.chat(owner, text.trim()));
      setText('');
    } catch (cause) {
      setChatError(cause instanceof Error ? cause.message : 'Your message was not sent.');
    } finally {
      setSending(false);
    }
  }

  const back = <Button variant="outline" size="sm" onClick={onBack}>Back</Button>;
  if (!stream) {
    return (
      <Card>
        <CardContent className="space-y-4 p-6 pt-6">
          {error ? (
            <>
              <NotificationBanner variant="error">{error}</NotificationBanner>
              <Button size="sm" onClick={() => void refresh()}>Try again</Button>
            </>
          ) : (
            <Spinner label="Loading the stream" />
          )}
          <div>{back}</div>
        </CardContent>
      </Card>
    );
  }
  if (stream.status !== 'LIVE') {
    return (
      <Card>
        <CardContent className="space-y-4 p-6 pt-6">
          <PageHeader
            title={stream.status === 'ENDED' ? 'This broadcast has ended' : 'The stream has not started yet'}
            description={stream.status === 'ENDED' ? 'Thank you for watching.' : 'This page updates by itself when the organiser goes live.'}
          />
          {back}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-xl font-bold text-[var(--foreground)]">{stream.title || 'Live stream'}</h1>
          <StatusPill tone="success" dot>Live</StatusPill>
        </div>
        {back}
      </div>

      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-3">
        {/* 16:9 Player Card */}
        <Card className="flex flex-col overflow-hidden lg:col-span-2">
          <div className="relative aspect-video bg-[#1E1B4B]">
            {src ? (
              <iframe
                key={src}
                src={src}
                title={camera?.label ?? 'Live video'}
                className="h-full w-full border-0"
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : (
              <p className="grid h-full place-items-center text-sm text-[#EEF0FF]">There is no video to show yet.</p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] p-4">
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">{stream.title || 'Community broadcast'}</p>
              <p className="text-xs text-[var(--muted-foreground)]">
                {camera ? `Active feed: ${camera.label}` : 'Waiting for camera feed'}
              </p>
            </div>
            {stream.cameras.length > 1 ? (
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Choose a video">
                <span className="mr-1 text-xs font-semibold text-[var(--muted-foreground)]">Camera:</span>
                {stream.cameras.map((item) => {
                  const selected = item.id === camera?.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setChosenId(item.id)}
                      className={cn(
                        'rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors',
                        selected
                          ? 'border-[#004AC6] bg-[#004AC6] text-white'
                          : 'border-[var(--border)] bg-[#F2F3FF] text-[var(--foreground)] hover:bg-[#EAEDFF]',
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </Card>

        {/* Match Chat Panel */}
        <Card className="flex h-full flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Match chat</h2>
            <StatusPill tone="success" dot>Live</StatusPill>
          </div>
          <CardContent className="flex flex-1 flex-col justify-between gap-3 p-4 pt-4">
            <ul className="max-h-80 flex-1 space-y-2.5 overflow-y-auto text-xs" aria-live="polite">
              {stream.messages.length === 0 ? (
                <li className="text-[var(--muted-foreground)]">No messages yet.</li>
              ) : null}
              {[...stream.messages].reverse().map((message) => (
                <li
                  key={message.id}
                  className={
                    message.commentary
                      ? 'rounded-lg border border-[#004AC6]/25 bg-[#FEF3C7]/45 p-2.5'
                      : 'space-y-0.5'
                  }
                >
                  <p className={message.commentary ? 'font-semibold text-[#004AC6]' : 'font-semibold text-[var(--foreground)]'}>
                    {message.commentary ? 'Organizer commentary' : message.authorName}
                  </p>
                  <p className="break-words text-[var(--muted-foreground)]">{message.text}</p>
                </li>
              ))}
            </ul>
            <div className="space-y-2 border-t border-[var(--border)] pt-3">
              <form className="flex gap-2" onSubmit={send}>
                <Input
                  aria-label="Your message"
                  placeholder="Post message..."
                  maxLength={500}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                />
                <Button type="submit" size="sm" disabled={sending || !text.trim()}>
                  <SportsIcon name="check" className="h-3.5 w-3.5" />
                  Send
                </Button>
              </form>
              {chatError ? <p role="alert" className="text-xs text-[#BA1A1A]">{chatError}</p> : null}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
