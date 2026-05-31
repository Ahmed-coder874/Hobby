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

  const total = rows.reduce((sum, r) => sum + Number(r.totalHours), 0);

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

  const streakResult = await db.execute(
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

  const streak = (streakResult.rows[0] as { streak: number } | undefined)?.streak ?? 0;

  res.json({
    totalHobbies: Number(hobbyCount?.count ?? 0),
    totalHours: Number(progressTotals?.totalHours ?? 0),
    totalTasks: Number(progressTotals?.totalTasks ?? 0),
    streakDays: Number(streak),
    mostActiveHobby: mostActive?.name ?? null,
  });
});

export default router;
