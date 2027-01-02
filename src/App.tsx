import { Fragment, useEffect, useRef, useState, type MouseEvent } from 'react';
import { getPortalAccessRule, hasAnyRole } from '@manacommunityapp/auth-sdk';
import { PortalAccessProvider } from '@manacommunityapp/auth-sdk/react';
import { createAnalyticsHubApi, createAuthApi, createMyAccessApi, createHealthIntelligenceApi, createNodApi, listPortalNodModules, NOD_PORTAL_PROFILES, resolveNodModuleContext, ManaApiError, type StoredUser } from '@manacommunityapp/api-sdk';
import type { SharedPatientRecords } from '@manacommunityapp/types';
import { AppShell, AuthPanel, Button, Card, CardContent, MyAccessView, NodModuleDrawerButton, PageHeader, PortalAnalyticsHubView, Spinner, UserProfileMenu, type AppShellNavGroup } from '@manacommunityapp/ui-kit';
import { api, onUnauthorized } from './lib/api';
import { initialsOf, SportsIcon, StatusPill, type SportsIconName } from './components/SportsUi';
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
const nodApi = createNodApi(api);
const nodProfile = NOD_PORTAL_PROFILES[portalId];
const nodModules = listPortalNodModules(portalId);
const accessRule = getPortalAccessRule(portalId);

const navGroups: readonly AppShellNavGroup[] = [
  {
    id: 'overview-group',
    title: 'Overview',
    items: [{ id: 'overview', label: 'Workspace home', href: '/' }],
  },
  {
    id: 'community-group',
    title: 'Community',
    items: [
      { id: 'academy', label: 'Academy batches', href: '/academy' },
      { id: 'coaches', label: 'Community trainers', href: '/coaches' },
      { id: 'coach-directory', label: 'Platform coaches', href: '/coach-directory' },
      { id: 'players', label: 'Player profile', href: '/player-profile' },
      { id: 'sessions', label: 'Training sessions', href: '/sessions' },
    ],
  },
  {
    id: 'competition-group',
    title: 'Competition',
    items: [
      { id: 'tournaments', label: 'Tournaments', href: '/tournaments' },
      { id: 'feed', label: 'Match feed', href: '/feed' },
      { id: 'fan-picks', label: 'Fan picks', href: '/fan-picks' },
      { id: 'challenges', label: 'Challenges', href: '/challenges' },
      { id: 'rankings', label: 'Rankings', href: '/rankings' },
      { id: 'my-teams', label: 'My teams', href: '/my-teams' },
      { id: 'my-auctions', label: 'My auctions', href: '/my-auctions' },
    ],
  },
  {
    id: 'operations-group',
    title: 'Operations',
    items: [
      { id: 'attendance', label: 'Karate attendance', href: '/attendance' },
      { id: 'karate-exams', label: 'Karate grading exams', href: '/karate-exams' },
      { id: 'trainer-review', label: 'Trainer applications', href: '/trainer-applications' },
      { id: 'live-scoring', label: 'Live scoring', href: '/live-scoring' },
      { id: 'live', label: 'Live streams', href: '/live' },
      { id: 'venues', label: 'Venues', href: '/venues' },
      { id: 'sports-ops', label: 'Sports operations', href: '/sports-ops' },
      { id: 'insurance', label: 'Team insurance', href: '/insurance' },
      { id: 'analytics', label: 'Analytics hub', href: '/analytics' },
      { id: 'workforce', label: 'Coaches & staff', href: '/workforce' },
    ],
  },
];

type ShortcutSpec = {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  icon: SportsIconName;
  tone?: 'secondary' | 'warning';
};

const SHORTCUT_COLUMNS: ReadonlyArray<{ title: string; items: readonly ShortcutSpec[] }> = [
  {
    title: 'Matchday & live',
    items: [
      { id: 'live-scoring', title: 'Live scoring console', subtitle: 'Record ball & point events', href: '/live-scoring', icon: 'scoreboard' },
      { id: 'live', title: 'Live streams', subtitle: 'Watch or manage feeds', href: '/live', icon: 'live' },
    ],
  },
  {
    title: 'Community & training',
    items: [
      { id: 'tournaments', title: 'Tournaments', subtitle: 'Events & fixture plans', href: '/tournaments', icon: 'trophy' },
      { id: 'sessions', title: 'Training sessions', subtitle: 'Browse open trainer slots', href: '/sessions', icon: 'calendar' },
    ],
  },
  {
    title: 'Operations & review',
    items: [
      { id: 'trainer-review', title: 'Trainer applications', subtitle: 'Review pending coaches', href: '/trainer-applications', icon: 'userCheck', tone: 'warning' },
      { id: 'sports-ops', title: 'Player auctions & ops', subtitle: 'Manage purses, waitlists & bids', href: '/sports-ops', icon: 'gavel' },
    ],
  },
];

type Session = { status: 'loading' } | { status: 'signed-out' } | { status: 'ready'; user: StoredUser } | { status: 'error'; message: string };
function errorMessage(error: unknown): string { return error instanceof Error ? error.message : 'Something went wrong. Please try again.'; }

function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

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

  const permittedNavGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => (item.id !== 'trainer-review' || canReview) && (!['attendance', 'karate-exams'].includes(item.id) || canManageKarate),
      ),
    }))
    .filter((group) => group.items.length > 0);

  const permittedIds = new Set(permittedNavGroups.flatMap((g) => g.items.map((i) => i.id)));
  const featuredShortcutIds = new Set(SHORTCUT_COLUMNS.flatMap((col) => col.items.map((item) => item.id)));
  const additionalShortcuts = permittedNavGroups
    .flatMap((g) => g.items)
    .filter((item) => item.id !== 'overview' && !featuredShortcutIds.has(item.id));

  const displayName = user.fullName || user.email || String(user.userId);
  const firstName = (user.fullName || '').trim().split(/\s+/)[0] || displayName;
  const communityDisplay = user.communityName || (user.communityId ? `Community #${user.communityId}` : 'Not selected');

  return (
    <PortalAccessProvider
      portal={portalId}
      subject={user}
      rule={accessRule}
      fallback={<main className="grid min-h-screen place-items-center"><Spinner label="Verifying workspace access" /></main>}
      denied={(decision) => <main className="mx-auto grid min-h-screen max-w-xl place-items-center p-6"><Card><CardContent className="space-y-4 p-6"><PageHeader title="Workspace unavailable" description={decision.message} />{decision.reason === 'role_or_permission_required' ? <MyAccessView client={myAccess} /> : null}<Button variant="outline" onClick={onLogout} disabled={busy}>Sign out</Button></CardContent></Card></main>}
    >
      <AppShell
        brand={
          <span className="flex items-center gap-2.5 text-white">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#004AC6] text-white shadow-xs">
              <SportsIcon name="trophy" className="h-4 w-4" />
            </span>
            <span className="font-bold tracking-tight">Mana Sports</span>
          </span>
        }
        portalName={user.communityName || portalName}
        sidebarVariant="brand"
        activeItemId={activeItemId}
        onNavigate={navigate}
        navGroups={permittedNavGroups}
        headerActions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[#F2F3FF] px-2.5 py-1 text-xs font-semibold text-[#434655]">
            <SportsIcon name="verified" className="h-3.5 w-3.5 text-[#006247]" />
            <span>{workspaceLabel} access verified</span>
          </span>
        }
        footer={
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/15 text-xs font-bold text-white">
              {initialsOf(displayName)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{displayName}</p>
              <p className="truncate text-[11px] text-[#B4C5FF]">{user.role || 'Sports member'}</p>
            </div>
          </div>
        }
        userMenu={
          <UserProfileMenu
            name={displayName}
            email={user.email}
            roleLabel={user.role || 'Sports'}
            contextLabel={communityDisplay}
            profileHref="/player-profile"
            onLogout={onLogout}
            busy={busy}
          />
        }
      >
        <Fragment key={activeItemId}>
          {analyticsRoute ? (
            <PortalAnalyticsHubView
              client={analyticsApi}
              pathname={pathname}
              onNavigate={(href) => setPathname(href)}
              title="Sports & Academy Analytics"
              description="Tournaments, academy batches, attendance, and personal activity insights."
              filterModules={(list) => {
                const preferred = list.filter((m) => ['sports', 'education', 'my-activity', 'my-work'].includes(m.key));
                return preferred.length > 0 ? preferred : list;
              }}
              resolveLink={(link) => {
                if (!link) return null;
                const p = link.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
                if (p === '/sports' || p === '/sports-admin' || p === '/events') return '/tournaments';
                if (p === '/sports-ops') return '/sports-ops';
                if (p === '/academy' || p.startsWith('/academy/')) return '/academy';
                if (p === '/attendance') return '/attendance';
                if (p === '/bookings' || p === '/facilities') return '/venues';
                if (p === '/insurance') return '/insurance';
                if (p === '/workforce' || p.startsWith('/staff')) return '/workforce';
                return null;
              }}
            />
          ) : workforceRoute ? <WorkforcePage /> : sportsOpsRoute ? <SportsOpsExtPage canManageAllSubscriptions={canManageAllSubscriptions} /> : fanPicksRoute ? <SportsCommunityHubPage communityId={user.communityId} initialTab="fan-picks" /> : challengesRoute ? <SportsCommunityHubPage communityId={user.communityId} initialTab="challenges" /> : rankingsRoute ? <SportsCommunityHubPage communityId={user.communityId} initialTab="rankings" /> : feedRoute ? <SportsClubsVenuesPage canManageVenues={canReview} initialTab="feed" /> : myTeamsRoute ? <SportsClubsVenuesPage canManageVenues={canReview} initialTab="my-teams" /> : myAuctionsRoute ? <SportsClubsVenuesPage canManageVenues={canReview} initialTab="my-auctions" /> : venuesRoute ? <SportsClubsVenuesPage canManageVenues={canReview} initialTab="venues" /> : insuranceRoute ? <SportsInsurancePage /> : tournaments ? <TournamentsPage /> : liveScoring ? <LiveScoringPage canScore={canReview} /> : live ? <LiveStreamsPage canManage={canReview && user.permissions?.includes('View Sports Main') === true} /> : sessions ? <SessionsPage /> : attendance ? canManageKarate ? <AttendancePage /> : <PageHeader title="Access unavailable" description="Sports management permission and a community are required." /> : karateExams ? canManageKarate ? <KarateExamsPage /> : <PageHeader title="Access unavailable" description="Sports management permission and a community are required." /> : trainerReview ? canReview ? <TrainerReviewPage /> : <PageHeader title="Access unavailable" description="Sports management permission is required." /> : playerProfile ? <PlayerProfilePage /> : trainers ? <TrainersPage /> : coaching ? <CoachingPage view={coaching} /> : (
            <div className="space-y-6">
              <PageHeader
                title={`${greetingForHour(new Date().getHours())}, ${firstName}`}
                description={`Active in ${communityDisplay}. Browse academy batches, live scoring, tournaments, and community sports operations.`}
                actions={
                  <>
                    <Button variant="outline" size="sm" onClick={() => navigate({ href: '/tournaments' })}>
                      <SportsIcon name="trophy" className="h-4 w-4" />
                      Tournaments
                    </Button>
                    <Button size="sm" onClick={() => navigate({ href: '/live-scoring' })}>
                      <SportsIcon name="scoreboard" className="h-4 w-4" />
                      Open live scorer
                    </Button>
                  </>
                }
              />

              {/* Four Summary Cards */}
              <section aria-label="Workspace summary" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="h-full">
                  <CardContent className="flex h-full flex-col justify-between gap-2 p-4 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--muted-foreground)]">Account</span>
                      <SportsIcon name="badge" className="h-5 w-5 text-[var(--primary)]" />
                    </div>
                    <div>
                      <p className="truncate text-sm font-semibold text-[var(--foreground)]">{displayName}</p>
                      <p className="truncate text-xs text-[var(--muted-foreground)]">{user.email || `User #${user.userId}`}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="h-full">
                  <CardContent className="flex h-full flex-col justify-between gap-2 p-4 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--muted-foreground)]">Workspace access</span>
                      <SportsIcon name="shield" className="h-5 w-5 text-[var(--primary)]" />
                    </div>
                    <div>
                      <p className="truncate text-sm font-semibold text-[var(--foreground)]">{user.role || workspaceLabel}</p>
                      <p className="text-xs text-[#006247]">{canReview ? 'Scoring, streams & management enabled' : 'Member workspace enabled'}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="h-full">
                  <CardContent className="flex h-full flex-col justify-between gap-2 p-4 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--muted-foreground)]">Session status</span>
                      <SportsIcon name="check" className="h-5 w-5 text-[var(--primary)]" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[var(--foreground)]">Authenticated</p>
                      <p className="text-xs text-[var(--muted-foreground)]">Verified active session</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="h-full">
                  <CardContent className="flex h-full flex-col justify-between gap-2 p-4 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--muted-foreground)]">Community</span>
                      <SportsIcon name="users" className="h-5 w-5 text-[var(--primary)]" />
                    </div>
                    <div>
                      <p className="truncate text-sm font-semibold text-[var(--foreground)]">{communityDisplay}</p>
                      <p className="text-xs text-[var(--muted-foreground)]">Active sports workspace</p>
                    </div>
                  </CardContent>
                </Card>
              </section>

              {/* Grouped Quick Shortcuts */}
              <section aria-label="Quick shortcuts" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[var(--foreground)]">Quick shortcuts</h2>
                  <span className="text-xs text-[var(--muted-foreground)]">Grouped by your active permissions</span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {SHORTCUT_COLUMNS.map((col) => {
                    const visibleItems = col.items.filter((item) => permittedIds.has(item.id));
                    if (visibleItems.length === 0) return null;
                    return (
                      <div key={col.title} className="flex flex-col gap-2">
                        <span className="text-xs font-semibold text-[var(--muted-foreground)]">{col.title}</span>
                        {visibleItems.map((item) => (
                          <a
                            key={item.id}
                            href={item.href}
                            onClick={(event) => followLink(event, item.href)}
                            className="sports-card-interactive flex items-center justify-between gap-3 p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={
                                  item.tone === 'warning'
                                    ? 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#684000]'
                                    : 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAEDFF] text-[#004AC6]'
                                }
                              >
                                <SportsIcon name={item.icon} className="h-5 w-5" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[var(--foreground)]">{item.title}</p>
                                <p className="truncate text-xs text-[var(--muted-foreground)]">{item.subtitle}</p>
                              </div>
                            </div>
                            <SportsIcon name="chevronRight" className="h-4 w-4 text-[var(--muted-foreground)]" />
                          </a>
                        ))}
                      </div>
                    );
                  })}
                </div>

                {additionalShortcuts.length > 0 ? (
                  <nav aria-label="More workspace modules" className="flex flex-wrap gap-2 pt-1">
                    {additionalShortcuts.map((item) => (
                      <a
                        key={item.id}
                        href={item.href ?? '/'}
                        onClick={(event) => followLink(event, item.href ?? '/')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)] transition-colors hover:border-[var(--primary)] hover:bg-[var(--muted)]"
                      >
                        {item.label}
                      </a>
                    ))}
                  </nav>
                ) : null}
              </section>

              {/* Consent-Shared Wellness & Biomarker Section */}
              <section aria-label="Consent-shared wellness" className="sports-card space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAEDFF] text-[#004AC6]">
                      <SportsIcon name="wellness" className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-[var(--foreground)]">
                          Consent-shared wellness &amp; biomarker progress
                        </h2>
                        <span className="sports-mono rounded-full bg-[#F2F3FF] px-2 py-0.5 text-xs font-semibold text-[#434655]">
                          {sharedWellness.length} {sharedWellness.length === 1 ? 'grant' : 'grants'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                        Sensitive member information. Only fields explicitly shared by member consent settings appear here.
                      </p>
                    </div>
                  </div>
                  <StatusPill tone={sharedWellness.length > 0 ? 'success' : 'neutral'} dot>
                    {sharedWellness.length > 0 ? 'Consent active' : 'No active grants'}
                  </StatusPill>
                </div>

                {sharedWellness.length === 0 ? (
                  <p className="border-t border-[var(--border)] pt-3 text-xs text-[var(--muted-foreground)]">
                    No residents have granted wellness sharing consent to your trainer account yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 border-t border-[var(--border)] pt-3 sm:grid-cols-2">
                    {sharedWellness.map((sw) => (
                      <div key={sw.grantUuid} className="rounded-lg border border-[var(--border)] bg-[#F2F3FF] p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[var(--foreground)]">{sw.patientName}</span>
                          <StatusPill tone="success">{sw.grantedScopes.join(', ')}</StatusPill>
                        </div>
                        <p className="mt-1 text-[var(--muted-foreground)]">Purpose: {sw.purpose}</p>
                        {sw.biomarkers.length > 0 ? (
                          <p className="sports-mono mt-1.5 font-medium text-[var(--foreground)]">
                            {sw.biomarkers.map((b) => `${b.biomarkerName}: ${b.numericValue} ${b.unit}`).join(' · ')}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </Fragment>
      </AppShell>
      <NodModuleDrawerButton
        variant="floating"
        client={nodApi}
        appId={nodProfile.id}
        portalName={nodProfile.name}
        skillName={nodProfile.skill}
        activeModule={resolveNodModuleContext(portalId, pathname)}
        modules={nodModules}
        reviewerName={user.fullName || user.email}
        guardrails={nodProfile.guardrails}
      />
    </PortalAccessProvider>
  );
}

export default function App() {
  const [session, setSession] = useState<Session>({ status: 'loading' });
  const [sessionNotice, setSessionNotice] = useState('');
  const sessionStatusRef = useRef<Session['status']>('loading');
  const [busy, setBusy] = useState(false);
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
