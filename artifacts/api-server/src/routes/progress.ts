import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, progressEntriesTable, hobbiesTable } from "@workspace/db";
import { AddProgressBody } from "@workspace/api-zod";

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

router.get("/progress", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const rows = await db
    .select({
      id: progressEntriesTable.id,
      userId: progressEntriesTable.userId,
      hobbyId: progressEntriesTable.hobbyId,
      hobbyName: hobbiesTable.name,
      hoursSpent: progressEntriesTable.hoursSpent,
      tasksCompleted: progressEntriesTable.tasksCompleted,
      notes: progressEntriesTable.notes,
      date: progressEntriesTable.date,
      createdAt: progressEntriesTable.createdAt,
    })
    .from(progressEntriesTable)
    .innerJoin(hobbiesTable, eq(hobbiesTable.id, progressEntriesTable.hobbyId))
    .where(eq(progressEntriesTable.userId, userId))
    .orderBy(desc(progressEntriesTable.date), desc(progressEntriesTable.createdAt))
    .limit(100);

  res.json(
    rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/progress", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = AddProgressBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { hobbyId, hoursSpent, tasksCompleted, notes, date } = parsed.data;

  const [hobby] = await db
    .select()
    .from(hobbiesTable)
    .where(and(eq(hobbiesTable.id, hobbyId), eq(hobbiesTable.userId, userId)))
    .limit(1);

  if (!hobby) {
    res.status(404).json({ error: "Hobby not found" });
    return;
  }

  const [entry] = await db
    .insert(progressEntriesTable)
    .values({
      userId,
      hobbyId,
      hoursSpent,
      tasksCompleted,
      notes: notes ?? null,
      date,
    })
    .returning();

  if (!entry) {
    res.status(500).json({ error: "Failed to log progress" });
    return;
  }

  res.status(201).json({
    ...entry,
    hobbyName: hobby.name,
    createdAt: entry.createdAt.toISOString(),
  });
});

export default router;
