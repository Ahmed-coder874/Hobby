---
name: Streak SQL pattern
description: PostgreSQL CTEs for current streak and longest streak
---

**Current streak** (days in a row ending today):
```sql
WITH RECURSIVE streak AS (
  SELECT 0 AS cnt, CURRENT_DATE AS d
  UNION ALL
  SELECT cnt + 1, (d - INTERVAL '1 day')::date
  FROM streak
  WHERE cnt < 365 AND EXISTS (
    SELECT 1 FROM progress_entries
    WHERE user_id = $uid AND date = ((d - INTERVAL '1 day')::date)::text
  )
)
SELECT MAX(cnt) AS streak FROM streak
```

**Longest streak** (max consecutive run):
```sql
WITH daily AS (
  SELECT DISTINCT date::date AS d FROM progress_entries WHERE user_id = $uid
),
gaps AS (
  SELECT d, d - ROW_NUMBER() OVER (ORDER BY d) * INTERVAL '1 day' AS grp FROM daily
)
SELECT COALESCE(MAX(cnt), 0) AS longest FROM (
  SELECT COUNT(*) AS cnt FROM gaps GROUP BY grp
) sub
```

**Why:** `date` column is stored as TEXT (ISO string), so cast to `::date` for date arithmetic. The recursive CTE walks backwards from today.

**How to apply:** Used in `analytics.ts` (summary endpoint) and `coach.ts`. Dates stored as text — always cast with `::date`.
