import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, hobbiesTable, progressEntriesTable } from "@workspace/db";
import { AddHobbyBody, DeleteHobbyParams } from "@workspace/api-zod";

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

router.get("/hobbies", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const rows = await db
    .select({
      id: hobbiesTable.id,
      userId: hobbiesTable.userId,
      name: hobbiesTable.name,
      category: hobbiesTable.category,
      description: hobbiesTable.description,
      createdAt: hobbiesTable.createdAt,
      totalHours: sql<number>`COALESCE(SUM(${progressEntriesTable.hoursSpent}), 0)`,
    })
    .from(hobbiesTable)
    .leftJoin(
      progressEntriesTable,
      and(
        eq(progressEntriesTable.hobbyId, hobbiesTable.id),
        eq(progressEntriesTable.userId, hobbiesTable.userId)
      )
    )
    .where(eq(hobbiesTable.userId, userId))
    .groupBy(
      hobbiesTable.id,
      hobbiesTable.userId,
      hobbiesTable.name,
      hobbiesTable.category,
      hobbiesTable.description,
      hobbiesTable.createdAt
    )
    .orderBy(hobbiesTable.createdAt);

  res.json(
    rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      totalHours: Number(r.totalHours),
    }))
  );
});

router.post("/hobbies", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = AddHobbyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, category, description } = parsed.data;

  const [hobby] = await db
    .insert(hobbiesTable)
    .values({ userId, name, category, description: description ?? null })
    .returning();

  if (!hobby) {
    res.status(500).json({ error: "Failed to create hobby" });
    return;
  }

  res.status(201).json({
    ...hobby,
    createdAt: hobby.createdAt.toISOString(),
    totalHours: 0,
  });
});

router.delete("/hobbies/:id", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteHobbyParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid hobby id" });
    return;
  }

  const [deleted] = await db
    .delete(hobbiesTable)
    .where(and(eq(hobbiesTable.id, params.data.id), eq(hobbiesTable.userId, userId)))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Hobby not found" });
    return;
  }

  res.json({ message: "Hobby deleted" });
});

export default router;
