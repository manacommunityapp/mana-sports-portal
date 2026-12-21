import { useEffect, useState } from 'react';
import { Card, CardContent, PageHeader, Spinner, StatCard } from '@manacommunityapp/ui-kit';
import { createSportsPortalApi, type SportsPlayerProfile } from '@manacommunityapp/api-sdk';
import { api } from './lib/api';

const sports = createSportsPortalApi(api);

export default function PlayerProfilePage() {
  const [profile, setProfile] = useState<SportsPlayerProfile | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    sports.getMyPlayerProfile().then((result) => { if (active) setProfile(result); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load player profile.'); });
    return () => { active = false; };
  }, []);
  if (error) return <p role="alert" className="text-sm text-red-700">{error}</p>;
  if (!profile) return <Spinner label="Loading player profile" />;
  return <div className="space-y-5">
    <PageHeader title="My player profile" description={profile.name} />
    <div className="grid gap-4 sm:grid-cols-3">
      <StatCard label="Matches" value={String(profile.totalMatches)} />
      <StatCard label="Trophies" value={String(profile.totalTrophies)} />
      <StatCard label="Community rating" value={String(profile.communityRating)} />
    </div>
    <Card><CardContent className="space-y-3 p-5"><h2 className="font-semibold">Sport statistics</h2>
      {profile.sportStats.length ? profile.sportStats.map((stat) => <div className="border-t pt-3 text-sm" key={stat.sport}><strong>{stat.sport}</strong><p>{stat.matchesPlayed} matches · {stat.wins} wins · {stat.losses} losses · {stat.draws} draws</p></div>) : <p className="text-sm text-slate-600">No sport statistics yet.</p>}
    </CardContent></Card>
    <Card><CardContent className="space-y-3 p-5"><h2 className="font-semibold">Badges</h2>
      <div className="grid gap-3 sm:grid-cols-2">{profile.badges.filter((badge) => badge.isEarned).map((badge) => <div className="rounded-lg border p-3" key={badge.id}><strong>{badge.name}</strong><p className="text-sm text-slate-600">{badge.description}</p></div>)}</div>
      {!profile.badges.some((badge) => badge.isEarned) ? <p className="text-sm text-slate-600">No badges earned yet.</p> : null}
    </CardContent></Card>
    <Card><CardContent className="space-y-3 p-5"><h2 className="font-semibold">Recent matches</h2>
      {profile.recentMatches.length ? profile.recentMatches.map((match) => <div className="border-t pt-3 text-sm" key={match.matchId}>{match.sport} · {match.result} · {match.date}</div>) : <p className="text-sm text-slate-600">No recent matches.</p>}
    </CardContent></Card>
  </div>;
}
