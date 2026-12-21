# Mana Sports Portal

Independent React + TypeScript portal for the Mana ecosystem.

## Local development

From the frontend workspace root after installing pnpm dependencies:

```sh
pnpm --filter '@manacommunityapp/sports-portal' dev
```

The shell restores the cookie-backed Mana session, supports sign-in/sign-out, and applies the shared `sports` access rule. The tournament directory at `/tournaments` loads community tournaments and their sports events. The `/academy` and `/coach-directory` directories show active batches and coaches across the platform. The `/coaches` and `/sessions` directories show approved trainers and open slots for the active community. Sessions support date and sport filters. `/attendance` displays karate attendance by program and batch, and `/trainer-applications` supports community trainer review for sports managers with a required inline rejection reason. `/player-profile` shows the signed-in player's statistics, badges and recent matches. Player management, attendance recording and broader editing remain pending. Backend authorization remains authoritative.

- `/karate-exams` — list and schedule belt grading exams by community program and batch. Requires sports viewing and management permission plus an active community. The accompanying backend karate tenant-isolation change is required before rollout.
