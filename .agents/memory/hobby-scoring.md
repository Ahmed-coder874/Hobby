---
name: Hobby score formula
description: How the 0-100 skill score is computed per hobby
---

Score = `Math.min(100, Math.round(hoursScore + consistencyScore))`
- `hoursScore = Math.min(50, totalHours * 5)` — 10h = full 50 pts
- `consistencyScore = Math.min(50, uniqueDays * 2)` — 25 unique days = full 50 pts

Computed in `artifacts/api-server/src/routes/hobbies.ts` alongside the `GET /hobbies` query (uniqueDays from `COUNT(DISTINCT date)`).

**Why:** Two equal-weight components reward both volume and habit formation without one dominating.

**How to apply:** `score` is returned in the `Hobby` schema (OpenAPI spec) so the frontend hook `useGetHobbies()` already exposes it.
