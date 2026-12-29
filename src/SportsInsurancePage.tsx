import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  NotificationBanner,
  PageHeader,
  Select,
  Spinner,
  StatCard,
} from '@manacommunityapp/ui-kit';
import { api } from './lib/api';
import { countOf, NO_PROBLEMS, trackLoads } from './lib/loadProblems';
import { LoadProblemsBanner } from './lib/LoadProblemsBanner';

type AnyRec = Record<string, unknown>;

function asList(value: unknown): AnyRec[] {
  if (Array.isArray(value)) return value as AnyRec[];
  if (value && typeof value === 'object') {
    const obj = value as { data?: unknown; content?: unknown };
    if (Array.isArray(obj.data)) return obj.data as AnyRec[];
    if (Array.isArray(obj.content)) return obj.content as AnyRec[];
  }
  return [];
}

function textOf(row: AnyRec, ...keys: string[]): string {
  for (const key of keys) {
    const v = row[key];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
  }
  return '—';
}

export default function SportsInsurancePage() {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ variant: 'success' | 'error'; text: string } | null>(null);

  const [problems, setProblems] = useState(NO_PROBLEMS);
  // The backend has no insurance addresses at all while the feature is switched off there.
  const [switchedOff, setSwitchedOff] = useState(false);
  const [catalogue, setCatalogue] = useState<AnyRec[]>([]);
  const [enquiries, setEnquiries] = useState<AnyRec[]>([]);

  const [teamName, setTeamName] = useState('');
  const [sport, setSport] = useState('CRICKET');
  const [memberCount, setMemberCount] = useState('11');
  const [tournamentId, setTournamentId] = useState('');
  const [consented, setConsented] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const loads = trackLoads();
      const products = api.get<unknown>('/insurance/catalogue');
      const [missing, catalogueRows, enquiryRows] = await Promise.all([
        products.then(() => false, (cause: unknown) => (cause as { status?: unknown } | null)?.status === 404),
        loads.load('insurance products', products, null),
        loads.load('your enquiries', api.get<unknown>('/insurance/group-enquiries'), null),
      ]);
      setSwitchedOff(missing);
      setCatalogue(asList(catalogueRows));
      setEnquiries(asList(enquiryRows));
      setProblems(loads.problems());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!teamName.trim() || !consented) return;
    setBusy(true);
    setNotice(null);
    try {
      const consent = await api.post<AnyRec>('/insurance/consents', {
        purpose: 'GROUP_ENQUIRY',
        noticeVersion: 'v1',
      });
      const consentId = Number(consent?.id);
      if (!consentId) throw new Error('Unable to record consent for group enquiry.');
      const res = await api.post<AnyRec>('/insurance/sports-group-policy', {
        teamName: teamName.trim(),
        sport,
        memberCount: Math.max(2, Math.min(500, Number(memberCount) || 2)),
        tournamentId: tournamentId ? Number(tournamentId) : undefined,
        consentId,
      });
      setNotice({ variant: 'success', text: `Sports group policy enquiry submitted (${textOf(res, 'enquiryRef')}).` });
      setTeamName('');
      setTournamentId('');
      setConsented(false);
      await loadAll();
    } catch (err) {
      setNotice({ variant: 'error', text: err instanceof Error ? err.message : 'Enquiry submission failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (switchedOff) {
    return (
      <div className="space-y-6">
        <PageHeader title="Sports Group Insurance" description="Request accidental and tournament cover for teams and squads via verified IRDAI partners with explicit DPDP consent." />
        <EmptyState title="Insurance is not available" description="Insurance is not switched on for this server, so enquiries cannot be sent." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sports Group Insurance"
        description="Request accidental and tournament cover for teams and squads via verified IRDAI partners with explicit DPDP consent."
      />

      {notice && (
        <NotificationBanner variant={notice.variant} onDismiss={() => setNotice(null)}>
          {notice.text}
        </NotificationBanner>
      )}

      <LoadProblemsBanner problems={problems} onRetry={() => void loadAll()} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Verified Insurance Products" value={countOf(problems, catalogue.length, 'insurance products')} />
        <StatCard label="My Team Enquiries" value={countOf(problems, enquiries.length, 'your enquiries')} />
        <StatCard label="Sports Team Enquiries" value={countOf(problems, enquiries.filter((e) => e.organisationType === 'SPORTS_TEAM').length, 'your enquiries')} />
      </div>

      {loading ? (
        <div className="grid min-h-40 place-items-center"><Spinner label="Loading insurance catalogue" /></div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Request Team Group Policy</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
                <Input placeholder="Team or club name" value={teamName} onChange={(e) => setTeamName(e.target.value)} required />
                <div className="grid gap-2 sm:grid-cols-3">
                  <Select value={sport} onChange={(e) => setSport(e.target.value)}>
                    <option value="CRICKET">Cricket</option>
                    <option value="FOOTBALL">Football</option>
                    <option value="BADMINTON">Badminton</option>
                    <option value="BASKETBALL">Basketball</option>
                    <option value="TENNIS">Tennis</option>
                    <option value="OTHER">Other</option>
                  </Select>
                  <Input type="number" min="2" max="500" placeholder="Players" value={memberCount} onChange={(e) => setMemberCount(e.target.value)} required />
                  <Input type="number" min="1" placeholder="Tournament ID (opt.)" value={tournamentId} onChange={(e) => setTournamentId(e.target.value)} />
                </div>
                <label className="flex items-start gap-2 text-xs text-slate-600">
                  <input type="checkbox" checked={consented} onChange={(e) => setConsented(e.target.checked)} className="mt-0.5" required />
                  <span>I consent to Mana sharing this team enquiry with authorised insurance partners (`GROUP_ENQUIRY`).</span>
                </label>
                <Button type="submit" disabled={busy || !consented}>Submit Policy Enquiry</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>My Group Enquiries ({countOf(problems, enquiries.length, 'your enquiries')})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {problems.failed.has('your enquiries') ? null : enquiries.length === 0 ? (
                <EmptyState title="No enquiries yet" description="Submitted sports group insurance enquiries appear here." />
              ) : (
                enquiries.map((enq, idx) => (
                  <div key={String(enq.id ?? idx)} className="rounded-lg border p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <strong>{textOf(enq, 'organisationName')} · {textOf(enq, 'enquiryRef')}</strong>
                      <Badge>{textOf(enq, 'status')}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {textOf(enq, 'organisationType')} · Members: {textOf(enq, 'approxMembers')} · {textOf(enq, 'coverageSought')}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && catalogue.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Insurance Catalogue ({catalogue.length})</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {catalogue.slice(0, 12).map((item, idx) => (
              <div key={String(item.productVersionId ?? idx)} className="rounded-lg border p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <strong>{textOf(item, 'name')}</strong>
                  <Badge>{textOf(item, 'category')}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {textOf(item, 'insurerName')} · IRDAI: {textOf(item, 'irdaiRegistrationNo')}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
