import { Router, type IRouter } from "express";
import { eq, sql, sum } from "drizzle-orm";
import { db, progressEntriesTable, hobbiesTable } from "@workspace/db";

const router: IRouter = Router();

function requireAuth(
  req: Parameters<Parameters<IRouter["get"]>[1]>[0],
  res: Parameters<Parameters<IRouter["get"]>[1]>[1]
): number | null {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return null;
  }
  return userId;
}

router.get("/analytics/weekly", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const dates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split("T")[0]!);
  }

  const rows = await db
    .select({
      date: progressEntriesTable.date,
      hours: sql<number>`COALESCE(SUM(${progressEntriesTable.hoursSpent}), 0)`,
      tasks: sql<number>`COALESCE(SUM(${progressEntriesTable.tasksCompleted}), 0)`,
    })
    .from(progressEntriesTable)
    .where(
      sql`${progressEntriesTable.userId} = ${userId} AND ${progressEntriesTable.date} >= ${dates[0]}`
    )
    .groupBy(progressEntriesTable.date);

  const rowMap = new Map(rows.map((r) => [r.date, r]));
  const result = dates.map((date) => ({
    date,
    hours: Number(rowMap.get(date)?.hours ?? 0),
    tasks: Number(rowMap.get(date)?.tasks ?? 0),
  }));

  res.json(result);
});

router.get("/analytics/distribution", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const rows = await db
    .select({
      hobbyName: hobbiesTable.name,
      totalHours: sql<number>`COALESCE(SUM(${progressEntriesTable.hoursSpent}), 0)`,
    })
    .from(hobbiesTable)
    .leftJoin(
      progressEntriesTable,
      sql`${progressEntriesTable.hobbyId} = ${hobbiesTable.id} AND ${progressEntriesTable.userId} = ${hobbiesTable.userId}`
    )
    .where(eq(hobbiesTable.userId, userId))
    .groupBy(hobbiesTable.id, hobbiesTable.name)
    .having(sql`SUM(${progressEntriesTable.hoursSpent}) > 0`);

  const total = rows.reduce((s, r) => s + Number(r.totalHours), 0);
  const result = rows.map((r) => ({
    hobbyName: r.hobbyName,
    totalHours: Number(r.totalHours),
    percentage: total > 0 ? Math.round((Number(r.totalHours) / total) * 100) : 0,
  }));

  res.json(result);
});

router.get("/analytics/summary", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const [hobbyCount] = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(hobbiesTable)
    .where(eq(hobbiesTable.userId, userId));

  const [progressTotals] = await db
    .select({
      totalHours: sql<number>`COALESCE(SUM(${progressEntriesTable.hoursSpent}), 0)`,
      totalTasks: sql<number>`COALESCE(SUM(${progressEntriesTable.tasksCompleted}), 0)`,
    })
    .from(progressEntriesTable)
    .where(eq(progressEntriesTable.userId, userId));

  const [mostActive] = await db
    .select({
      name: hobbiesTable.name,
      totalHours: sum(progressEntriesTable.hoursSpent),
    })
    .from(progressEntriesTable)
    .innerJoin(hobbiesTable, eq(hobbiesTable.id, progressEntriesTable.hobbyId))
    .where(eq(progressEntriesTable.userId, userId))
    .groupBy(progressEntriesTable.hobbyId, hobbiesTable.name)
    .orderBy(sql`SUM(${progressEntriesTable.hoursSpent}) DESC`)
    .limit(1);

  // Current streak: consecutive days ending today (or yesterday)
  const currentStreakResult = await db.execute(
    sql`
      WITH RECURSIVE streak AS (
        SELECT 0 AS cnt, CURRENT_DATE AS d
        UNION ALL
        SELECT cnt + 1, (d - INTERVAL '1 day')::date
        FROM streak
        WHERE cnt < 365 AND EXISTS (
          SELECT 1 FROM progress_entries
          WHERE user_id = ${userId}
          AND date = ((d - INTERVAL '1 day')::date)::text
        )
      )
      SELECT MAX(cnt) AS streak FROM streak
    `
  );
  const streakDays = Number((currentStreakResult.rows[0] as any)?.streak ?? 0);

  // Longest streak: max consecutive day run
  const longestStreakResult = await db.execute(
    sql`
      WITH daily AS (
        SELECT DISTINCT date::date AS d FROM progress_entries WHERE user_id = ${userId}
      ),
      gaps AS (
        SELECT d, d - ROW_NUMBER() OVER (ORDER BY d) * INTERVAL '1 day' AS grp FROM daily
      )
      SELECT COALESCE(MAX(cnt), 0) AS longest FROM (
        SELECT COUNT(*) AS cnt FROM gaps GROUP BY grp
      ) sub
    `
  );
  const longestStreak = Number((longestStreakResult.rows[0] as any)?.longest ?? 0);

  res.json({
    totalHobbies: Number(hobbyCount?.count ?? 0),
    totalHours: Number(progressTotals?.totalHours ?? 0),
    totalTasks: Number(progressTotals?.totalTasks ?? 0),
    streakDays,
    longestStreak,
    mostActiveHobby: mostActive?.name ?? null,
  });
});

router.get("/analytics/insights", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const insights: Array<{
    type: string;
    title: string;
    description: string;
    value: string;
    trend: string;
  }> = [];

  // Most productive hobby
  const [topHobby] = await db
    .select({
      name: hobbiesTable.name,
      totalHours: sql<number>`COALESCE(SUM(${progressEntriesTable.hoursSpent}), 0)`,
    })
    .from(progressEntriesTable)
    .innerJoin(hobbiesTable, eq(hobbiesTable.id, progressEntriesTable.hobbyId))
    .where(eq(progressEntriesTable.userId, userId))
    .groupBy(progressEntriesTable.hobbyId, hobbiesTable.name)
    .orderBy(sql`SUM(${progressEntriesTable.hoursSpent}) DESC`)
    .limit(1);

  if (topHobby) {
    insights.push({
      type: "productivity",
      title: "Most Productive Hobby",
      description: `You've invested the most time into ${topHobby.name}. Keep building that momentum!`,
      value: `${Number(topHobby.totalHours).toFixed(1)}h total`,
      trend: "up",
    });
  }

  // Best performing day of week
  const dayResult = await db.execute(
    sql`
      SELECT TO_CHAR(date::date, 'Day') AS day_name,
             SUM(hours_spent) AS total_hours
      FROM progress_entries
      WHERE user_id = ${userId}
      GROUP BY TO_CHAR(date::date, 'Day'), EXTRACT(DOW FROM date::date)
      ORDER BY total_hours DESC
      LIMIT 1
    `
  );
  const bestDay = dayResult.rows[0] as { day_name: string; total_hours: number } | undefined;
  if (bestDay) {
    insights.push({
      type: "consistency",
      title: "Peak Performance Day",
      description: `${bestDay.day_name.trim()} is your most productive day of the week. Schedule your key sessions then.`,
      value: `${Number(bestDay.total_hours).toFixed(1)}h on ${bestDay.day_name.trim()}s`,
      trend: "up",
    });
  }

  // Least active hobby (has history but nothing in last 14 days)
  const inactiveResult = await db.execute(
    sql`
      SELECT h.name
      FROM hobbies h
      WHERE h.user_id = ${userId}
        AND EXISTS (
          SELECT 1 FROM progress_entries pe WHERE pe.hobby_id = h.id AND pe.user_id = h.user_id
        )
        AND NOT EXISTS (
          SELECT 1 FROM progress_entries pe
          WHERE pe.hobby_id = h.id AND pe.user_id = h.user_id
            AND pe.date >= (CURRENT_DATE - INTERVAL '14 days')::text
        )
      ORDER BY h.name
      LIMIT 1
    `
  );
  const inactiveHobby = inactiveResult.rows[0] as { name: string } | undefined;
  if (inactiveHobby) {
    insights.push({
      type: "improvement",
      title: "Hobby Needs Attention",
      description: `You haven't practiced ${inactiveHobby.name} in over 2 weeks. A short session today would reignite momentum.`,
      value: `${inactiveHobby.name} — 14+ days idle`,
      trend: "down",
    });
  }

  // Total consistency: unique active days
  const [activeDays] = await db
    .select({ count: sql<number>`COUNT(DISTINCT date)` })
    .from(progressEntriesTable)
    .where(eq(progressEntriesTable.userId, userId));

  if (Number(activeDays?.count ?? 0) > 0) {
    const days = Number(activeDays!.count);
    const quality = days >= 30 ? "elite" : days >= 14 ? "strong" : days >= 7 ? "growing" : "starting";
    insights.push({
      type: "achievement",
      title: "Consistency Score",
      description:
        quality === "elite"
          ? "30+ active days! You have elite-level consistency. Most people quit in week 1."
          : quality === "strong"
          ? "14+ active days — your habit is forming. Stay consistent for even bigger gains."
          : quality === "growing"
          ? "A week of activity! You've started building a real habit. Don't break the chain."
          : "Every journey starts with a single step. You've begun — that matters more than you think.",
      value: `${days} active days`,
      trend: "up",
    });
  }

  // Weekly hours comparison (this week vs last week)
  const weekCompResult = await db.execute(
    sql`
      SELECT
        SUM(CASE WHEN date >= (CURRENT_DATE - INTERVAL '6 days')::text THEN hours_spent ELSE 0 END) AS this_week,
        SUM(CASE WHEN date >= (CURRENT_DATE - INTERVAL '13 days')::text AND date < (CURRENT_DATE - INTERVAL '6 days')::text THEN hours_spent ELSE 0 END) AS last_week
      FROM progress_entries
      WHERE user_id = ${userId}
    `
  );
  const weekComp = weekCompResult.rows[0] as { this_week: number; last_week: number } | undefined;
  if (weekComp && Number(weekComp.last_week) > 0) {
    const thisW = Number(weekComp.this_week);
    const lastW = Number(weekComp.last_week);
    const pct = Math.round(((thisW - lastW) / lastW) * 100);
    insights.push({
      type: pct >= 0 ? "productivity" : "improvement",
      title: "Weekly Trend",
      description:
        pct >= 0
          ? `You practiced ${pct}% more this week than last. Momentum is building!`
          : `Your practice time dropped ${Math.abs(pct)}% vs last week. Recharge and get back on track.`,
      value: `${thisW.toFixed(1)}h this week vs ${lastW.toFixed(1)}h last week`,
      trend: pct >= 0 ? "up" : "down",
    });
  }

  res.json(insights);
});

export default router;
