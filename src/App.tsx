import { Fragment, useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { getPortalAccessRule, hasAnyRole } from '@manacommunityapp/auth-sdk';
import { PortalAccessProvider } from '@manacommunityapp/auth-sdk/react';
import { createAnalyticsHubApi, createAuthApi, createMyAccessApi, createHealthIntelligenceApi, ManaApiError, type StoredUser } from '@manacommunityapp/api-sdk';
import type { SharedPatientRecords } from '@manacommunityapp/types';
import { AppShell, AuthPanel, Badge, Button, Card, CardContent, MyAccessView, NotificationBanner, PageHeader, PortalAnalyticsHubView, Spinner, StatCard, UserProfileMenu } from '@manacommunityapp/ui-kit';
import { api, onUnauthorized } from './lib/api';
import TournamentsPage from './TournamentsPage';
import CoachingPage from './CoachingPage';
import SessionsPage from './SessionsPage';
import TrainersPage from './TrainersPage';
import AttendancePage from './AttendancePage';
import TrainerReviewPage from './TrainerReviewPage';
import PlayerProfilePage from './PlayerProfilePage';
import KarateExamsPage from './KarateExamsPage';
import LiveStreamsPage from './LiveStreamsPage';
import LiveScoringPage from './LiveScoringPage';
import WorkforcePage from './WorkforcePage';
import SportsOpsExtPage from './SportsOpsExtPage';
import SportsCommunityHubPage from './SportsCommunityHubPage';
import SportsClubsVenuesPage from './SportsClubsVenuesPage';
import SportsInsurancePage from './SportsInsurancePage';
import './index.css';

const portalName = 'Mana Sports Portal';
const portalId = 'sports' as const;
const workspaceLabel = 'sports workspace';
const auth = createAuthApi(api);
const myAccess = createMyAccessApi(api);
const analyticsApi = createAnalyticsHubApi(api);
const hi = createHealthIntelligenceApi(api);
const accessRule = getPortalAccessRule(portalId);
const navGroups = [{ id: 'workspace', title: 'Workspace', items: [
  { id: 'overview', label: 'Overview', href: '/' },
  { id: 'academy', label: 'Academy batches', href: '/academy' },
  { id: 'coaches', label: 'Community trainers', href: '/coaches' },
  { id: 'coach-directory', label: 'Platform coaches', href: '/coach-directory' },
  { id: 'players', label: 'My player profile', href: '/player-profile' },
  { id: 'sessions', label: 'Sessions', href: '/sessions' },
  { id: 'attendance', label: 'Karate attendance', href: '/attendance' },
  { id: 'karate-exams', label: 'Karate grading exams', href: '/karate-exams' },
  { id: 'trainer-review', label: 'Trainer applications', href: '/trainer-applications' },
  { id: 'tournaments', label: 'Tournaments', href: '/tournaments' },
  { id: 'fan-picks', label: 'Fan Picks', href: '/fan-picks' },
  { id: 'challenges', label: 'Challenges', href: '/challenges' },
  { id: 'rankings', label: 'Rankings', href: '/rankings' },
  { id: 'feed', label: 'Match Feed', href: '/feed' },
  { id: 'my-teams', label: 'My Teams', href: '/my-teams' },
  { id: 'my-auctions', label: 'My Auctions', href: '/my-auctions' },
  { id: 'venues', label: 'Venues', href: '/venues' },
  { id: 'insurance', label: 'Team Insurance', href: '/insurance' },
  { id: 'live-scoring', label: 'Live scoring', href: '/live-scoring' },
  { id: 'live', label: 'Live streams', href: '/live' },
  { id: 'sports-ops', label: 'Auctions, Passes & Sponsors', href: '/sports-ops' },
  { id: 'analytics', label: 'Analytics Hub', href: '/analytics' },
  { id: 'workforce', label: 'Coaches & Staff', href: '/workforce' },
] }];
type Session = { status: 'loading' } | { status: 'signed-out' } | { status: 'ready'; user: StoredUser } | { status: 'error'; message: string };
function errorMessage(error: unknown): string { return error instanceof Error ? error.message : 'Something went wrong. Please try again.'; }

function Workspace({ user, onLogout, busy }: { user: StoredUser; onLogout(): void; busy: boolean }) {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  useEffect(() => {
    const sync = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  function navigate(item: { href?: string }) {
    if (!item.href) return;
    window.history.pushState(null, '', item.href);
    setPathname(item.href);
    window.scrollTo(0, 0);
  }
  // A plain click changes the page in place; opening a link in a new tab still works.
  function followLink(event: MouseEvent, href: string) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate({ href });
  }
  const analyticsRoute = pathname === '/analytics' || pathname.startsWith('/analytics/');
  const tournaments = pathname === '/tournaments';
  const liveScoring = pathname === '/live-scoring';
  const live = pathname === '/live';
  const sessions = pathname === '/sessions';
  const trainers = pathname === '/coaches';
  const attendance = pathname === '/attendance';
  const karateExams = pathname === '/karate-exams';
  const trainerReview = pathname === '/trainer-applications';
  const playerProfile = pathname === '/player-profile';
  const fanPicksRoute = pathname === '/fan-picks';
  const challengesRoute = pathname === '/challenges';
  const rankingsRoute = pathname === '/rankings';
  const feedRoute = pathname === '/feed';
  const myTeamsRoute = pathname === '/my-teams';
  const myAuctionsRoute = pathname === '/my-auctions';
  const venuesRoute = pathname === '/venues';
  const insuranceRoute = pathname === '/insurance';
  const sportsOpsRoute = pathname === '/sports-ops';
  const workforceRoute = pathname === '/workforce';
  const canManageAllSubscriptions = hasAnyRole(user.role, user.roles, ['ADMIN', 'SOCIETY_ADMIN', 'STAFF', 'FACILITY_MANAGER', 'SUPER_ADMIN']);
  const canReview = user.permissions?.includes('Create/Edit Sports Main') === true;
  const canManageKarate = Boolean(user.communityId) && canReview && (user.permissions?.some((permission) => ['View Sports Main', 'View Sports Menu'].includes(permission)) ?? false);
  const coaching = pathname === '/academy' ? 'batches' : pathname === '/coach-directory' ? 'coaches' : null;
  const activeItemId = analyticsRoute ? 'analytics' : sportsOpsRoute ? 'sports-ops' : tournaments ? 'tournaments' : fanPicksRoute ? 'fan-picks' : challengesRoute ? 'challenges' : rankingsRoute ? 'rankings' : feedRoute ? 'feed' : myTeamsRoute ? 'my-teams' : myAuctionsRoute ? 'my-auctions' : venuesRoute ? 'venues' : insuranceRoute ? 'insurance' : liveScoring ? 'live-scoring' : live ? 'live' : sessions ? 'sessions' : attendance ? 'attendance' : karateExams ? 'karate-exams' : trainerReview ? 'trainer-review' : playerProfile ? 'players' : trainers ? 'coaches' : workforceRoute ? 'workforce' : coaching === 'batches' ? 'academy' : coaching === 'coaches' ? 'coach-directory' : 'overview';
  const [sharedWellness, setSharedWellness] = useState<SharedPatientRecords[]>([]);
  useEffect(() => {
    hi.listSharedWithMe()
      .then((rows) => setSharedWellness(rows.filter((r) => r.grantedScopes.includes('WELLNESS') || r.grantedScopes.includes('BIOMARKERS'))))
      .catch(() => setSharedWellness([]));
  }, []);
  return (
    <PortalAccessProvider
      portal={portalId}
      subject={user}
      rule={accessRule}
      fallback={<main className="grid min-h-screen place-items-center"><Spinner label="Verifying workspace access" /></main>}
      denied={(decision) => <main className="mx-auto grid min-h-screen max-w-xl place-items-center p-6"><Card><CardContent className="space-y-4 p-6"><PageHeader title="Workspace unavailable" description={decision.message} />{decision.reason === 'role_or_permission_required' ? <MyAccessView client={myAccess} /> : null}<Button variant="outline" onClick={onLogout} disabled={busy}>Sign out</Button></CardContent></Card></main>}
    >
      <AppShell
        brand={<span className="font-bold tracking-tight text-white">Mana</span>}
        portalName={portalName}
        sidebarVariant="brand"
        activeItemId={activeItemId}
        onNavigate={navigate}
        navGroups={navGroups.map((group) => ({ ...group, items: group.items.filter((item) => (item.id !== 'trainer-review' || canReview) && (!['attendance', 'karate-exams'].includes(item.id) || canManageKarate)) }))}
        headerActions={<Badge variant="success">{workspaceLabel} access verified</Badge>}
        userMenu={
          <UserProfileMenu
            name={user.fullName || user.email || String(user.userId)}
            email={user.email}
            roleLabel={user.role || 'Sports'}
            contextLabel={user.communityName || (user.communityId ? `Community #${user.communityId}` : 'Sports workspace')}
            profileHref="/player-profile"
            onLogout={onLogout}
            busy={busy}
          />
        }
      >
        <Fragment key={activeItemId}>
        {analyticsRoute ? <PortalAnalyticsHubView client={analyticsApi} pathname={pathname} onNavigate={(href) => setPathname(href)} title="Sports & Academy Analytics" description="Tournaments, academy batches, attendance, and personal activity insights." /> : workforceRoute ? <WorkforcePage /> : sportsOpsRoute ? <SportsOpsExtPage canManageAllSubscriptions={canManageAllSubscriptions} /> : fanPicksRoute ? <SportsCommunityHubPage communityId={user.communityId} initialTab="fan-picks" /> : challengesRoute ? <SportsCommunityHubPage communityId={user.communityId} initialTab="challenges" /> : rankingsRoute ? <SportsCommunityHubPage communityId={user.communityId} initialTab="rankings" /> : feedRoute ? <SportsClubsVenuesPage canManageVenues={canReview} initialTab="feed" /> : myTeamsRoute ? <SportsClubsVenuesPage canManageVenues={canReview} initialTab="my-teams" /> : myAuctionsRoute ? <SportsClubsVenuesPage canManageVenues={canReview} initialTab="my-auctions" /> : venuesRoute ? <SportsClubsVenuesPage canManageVenues={canReview} initialTab="venues" /> : insuranceRoute ? <SportsInsurancePage /> : tournaments ? <TournamentsPage /> : liveScoring ? <LiveScoringPage canScore={canReview} /> : live ? <LiveStreamsPage canManage={canReview && user.permissions?.includes('View Sports Main') === true} /> : sessions ? <SessionsPage /> : attendance ? canManageKarate ? <AttendancePage /> : <PageHeader title="Access unavailable" description="Sports management permission and a community are required." /> : karateExams ? canManageKarate ? <KarateExamsPage /> : <PageHeader title="Access unavailable" description="Sports management permission and a community are required." /> : trainerReview ? canReview ? <TrainerReviewPage /> : <PageHeader title="Access unavailable" description="Sports management permission is required." /> : playerProfile ? <PlayerProfilePage /> : trainers ? <TrainersPage /> : coaching ? <CoachingPage view={coaching} /> : <>
        <PageHeader title={portalName} description={`Workspace for authorised ${workspaceLabel} accounts.`} />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Account" value={user.fullName || user.email || user.userId} />
          <StatCard label="Workspace" value={workspaceLabel} />
          <StatCard label="Authentication" value="Verified session" />
          <StatCard label="Community" value={user.communityName || (user.communityId ? `Community #${user.communityId}` : 'Not selected')} />
        </div>
        <Card className="mt-6"><CardContent className="space-y-2 p-6">
          <h2 className="font-semibold">Sports workspace</h2>
          <p className="text-sm text-slate-600">Browse academy batches, coaches, sessions, tournaments and live streams, or manage your player profile. Attendance, grading exams and trainer reviews appear when your account has the required community permissions.</p>
          <nav aria-label="Sports shortcuts" className="grid gap-3 pt-3 sm:grid-cols-2 lg:grid-cols-3">{navGroups.flatMap((group) => group.items).filter((item) => item.id !== 'overview' && (item.id !== 'trainer-review' || canReview) && (!['attendance', 'karate-exams'].includes(item.id) || canManageKarate)).map((item) => <a key={item.id} href={item.href} onClick={(event) => followLink(event, item.href)} className="rounded-lg border border-slate-200 p-3 text-sm font-medium text-emerald-800 hover:bg-emerald-50">{item.label}</a>)}</nav>
        </CardContent></Card>
        <Card className="mt-6"><CardContent className="space-y-3 p-6">
          <h2 className="font-semibold">Member-Consented Wellness &amp; Biomarker Progress ({sharedWellness.length})</h2>
          {sharedWellness.length === 0 ? (
            <p className="text-sm text-slate-500">No residents have granted wellness sharing consent to your trainer account yet.</p>
          ) : (
            <div className="space-y-2">
              {sharedWellness.map((sw) => (
                <div key={sw.grantUuid} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{sw.patientName}</span>
                    <Badge variant="success">{sw.grantedScopes.join(', ')}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">Purpose: {sw.purpose}</p>
                  {sw.biomarkers.length > 0 && (
                    <p className="mt-1 text-xs text-slate-700">
                      Shared metrics: {sw.biomarkers.map((b) => `${b.biomarkerName}: ${b.numericValue} ${b.unit}`).join(' · ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent></Card>
        </>}
        </Fragment>
      </AppShell>
    </PortalAccessProvider>
  );
}

export default function App() {
  const [session, setSession] = useState<Session>({ status: 'loading' });
  const [sessionNotice, setSessionNotice] = useState('');
  const sessionStatusRef = useRef<Session['status']>('loading');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    sessionStatusRef.current = session.status;
  }, [session.status]);
  useEffect(() => {
    return onUnauthorized(() => {
      if (sessionStatusRef.current !== 'ready') return;
      sessionStatusRef.current = 'signed-out';
      setSessionNotice('Your session expired. Please sign in again.');
      setSession({ status: 'signed-out' });
    });
  }, []);
  useEffect(() => {
    let active = true;
    auth.getMe().then((user) => { if (active) setSession({ status: 'ready', user }); })
      .catch((cause: unknown) => {
        if (!active) return;
        if (cause instanceof ManaApiError && cause.status === 401) setSession({ status: 'signed-out' });
        else setSession({ status: 'error', message: errorMessage(cause) });
      });
    return () => { active = false; };
  }, []);
  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await auth.login({ identifier: identifier.trim(), password });
      setPassword('');
      setSession({ status: 'ready', user: await auth.getMe() });
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }
  async function handleLogout() {
    setBusy(true);
    try { await auth.logout(); } catch { /* clear the local view if the server session expired */ }
    setSessionNotice('');
    setSession({ status: 'signed-out' }); setBusy(false);
  }
  if (session.status === 'loading') return <main className="grid min-h-screen place-items-center"><Spinner label="Checking your Mana session" /></main>;
  if (session.status === 'error') return <main className="mx-auto grid min-h-screen max-w-xl place-items-center p-6"><Card><CardContent className="space-y-4 p-6"><PageHeader title="Could not verify your session" description={session.message} /><Button onClick={() => window.location.reload()}>Try again</Button></CardContent></Card></main>;
  if (session.status === 'signed-out') return (
    <AuthPanel
      description={`Use your Mana account to open the ${workspaceLabel}.`}
      auth={auth}
      signUpNote="New accounts start as standard Mana members. After signing in, submit an access request or ask your administrator for sports workspace access."
      notice={sessionNotice || undefined}
      onAuthenticated={async () => {
        setSessionNotice('');
        setSession({ status: 'ready', user: await auth.getMe() });
      }}
    />
  );
  return <Workspace user={session.user} onLogout={() => void handleLogout()} busy={busy} />;
}
