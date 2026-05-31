import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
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

router.get("/coach/tips", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const tips: Array<{
    tip: string;
    category: string;
    urgency: string;
    hobbyName: string | null;
  }> = [];

  const userHobbies = await db
    .select({ id: hobbiesTable.id, name: hobbiesTable.name, category: hobbiesTable.category })
    .from(hobbiesTable)
    .where(eq(hobbiesTable.userId, userId));

  if (userHobbies.length === 0) {
    tips.push({
      tip: "Start by adding your first hobby. Pick something you've always wanted to learn — the first step is the hardest.",
      category: "Getting Started",
      urgency: "high",
      hobbyName: null,
    });
    res.json(tips);
    return;
  }

  // Check last 3 days activity
  const recentActivity = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(progressEntriesTable)
    .where(
      sql`${progressEntriesTable.userId} = ${userId}
        AND ${progressEntriesTable.date} >= (CURRENT_DATE - INTERVAL '3 days')::text`
    );
  const recentCount = Number(recentActivity[0]?.count ?? 0);

  if (recentCount === 0) {
    tips.push({
      tip: "You haven't logged any practice in the last 3 days. Even 15 minutes a day compounds into mastery over weeks.",
      category: "Consistency",
      urgency: "high",
      hobbyName: null,
    });
  }

  // Total hours analysis per hobby
  const hobbyStats = await db
    .select({
      hobbyId: progressEntriesTable.hobbyId,
      name: hobbiesTable.name,
      category: hobbiesTable.category,
      totalHours: sql<number>`COALESCE(SUM(${progressEntriesTable.hoursSpent}), 0)`,
      totalSessions: sql<number>`COUNT(*)`,
      lastDate: sql<string>`MAX(${progressEntriesTable.date})`,
    })
    .from(progressEntriesTable)
    .innerJoin(hobbiesTable, eq(hobbiesTable.id, progressEntriesTable.hobbyId))
    .where(eq(progressEntriesTable.userId, userId))
    .groupBy(progressEntriesTable.hobbyId, hobbiesTable.name, hobbiesTable.category);

  const statsMap = new Map(hobbyStats.map((s) => [s.hobbyId, s]));

  for (const hobby of userHobbies) {
    const stat = statsMap.get(hobby.id);
    if (!stat) {
      tips.push({
        tip: `You added "${hobby.name}" but haven't logged any sessions yet. Start with a short 30-minute session to build the habit.`,
        category: "Getting Started",
        urgency: "high",
        hobbyName: hobby.name,
      });
      continue;
    }

    const hours = Number(stat.totalHours);
    const sessions = Number(stat.totalSessions);

    // Check for long gap
    const daysSinceLast = stat.lastDate
      ? Math.floor((Date.now() - new Date(stat.lastDate).getTime()) / 86400000)
      : 999;

    if (daysSinceLast >= 7) {
      tips.push({
        tip: `${hobby.name} needs your attention — it's been ${daysSinceLast} days since your last session. Research shows skill retention drops sharply after a week.`,
        category: "Consistency",
        urgency: daysSinceLast >= 14 ? "high" : "medium",
        hobbyName: hobby.name,
      });
    }

    // Category-specific tips
    if (hours < 5) {
      const categoryTips: Record<string, string> = {
        Music: `For ${hobby.name}, focus on fundamentals: proper technique beats speed. Practice scales or chords for 20 minutes daily.`,
        Fitness: `For ${hobby.name}, consistency beats intensity at the start. Aim for 3 sessions this week, even if short.`,
        Coding: `For ${hobby.name}, build something real, even if small. Projects teach more than tutorials alone.`,
        Art: `For ${hobby.name}, try a daily 10-minute sketch challenge. Volume of practice is the fastest path to improvement.`,
        Reading: `For ${hobby.name}, set a specific reading time (e.g., before bed). Starting small — even 10 pages — builds the habit.`,
        default: `You're just getting started with ${hobby.name}. Focus on showing up consistently before worrying about quality.`,
      };
      tips.push({
        tip: categoryTips[hobby.category] ?? categoryTips.default!,
        category: "Technique",
        urgency: "medium",
        hobbyName: hobby.name,
      });
    } else if (hours >= 20 && sessions > 10) {
      const milestoneMap: Record<string, string> = {
        Music: `With ${hours.toFixed(0)}h of ${hobby.name}, you're past the beginner phase. Learn a complete song or piece end-to-end.`,
        Fitness: `${hours.toFixed(0)} hours of ${hobby.name}! Time to track metrics: weight, reps, or distance to measure real progress.`,
        Coding: `${hours.toFixed(0)}h in ${hobby.name} — consider contributing to an open source project or building a portfolio piece.`,
        default: `${hours.toFixed(0)} hours logged in ${hobby.name}! Set a new challenge level — you're ready to advance.`,
      };
      tips.push({
        tip: milestoneMap[hobby.category] ?? milestoneMap.default!,
        category: "Progression",
        urgency: "low",
        hobbyName: hobby.name,
      });
    }
  }

  // Streak motivational tip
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
  const streak = Number((streakResult.rows[0] as any)?.streak ?? 0);

  if (streak >= 7) {
    tips.push({
      tip: `🔥 ${streak}-day streak! You're in the top tier of learners. On hard days, just log 5 minutes — protecting the streak matters more than the duration.`,
      category: "Motivation",
      urgency: "low",
      hobbyName: null,
    });
  } else if (streak > 0 && streak < 7) {
    tips.push({
      tip: `${streak} days in a row — you're building real momentum. Reach 7 days and it becomes a genuine habit.`,
      category: "Motivation",
      urgency: "low",
      hobbyName: null,
    });
  }

  res.json(tips.slice(0, 6));
});

export default router;
