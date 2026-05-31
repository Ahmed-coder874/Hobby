import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, hobbiesTable } from "@workspace/db";

const router: IRouter = Router();

type RecommendationRule = {
  name: string;
  category: string;
  reason: string;
  matchScore: number;
  triggers: string[];
};

const RECOMMENDATION_RULES: RecommendationRule[] = [
  {
    name: "Yoga",
    category: "Fitness",
    reason: "Complements physical hobbies with flexibility and mindfulness",
    matchScore: 90,
    triggers: ["Fitness", "Sports"],
  },
  {
    name: "Guitar",
    category: "Music",
    reason: "A great next step for music enthusiasts",
    matchScore: 85,
    triggers: ["Music", "Art"],
  },
  {
    name: "Open Source Contribution",
    category: "Coding",
    reason: "Level up your coding by contributing to real-world projects",
    matchScore: 88,
    triggers: ["Coding"],
  },
  {
    name: "Portrait Photography",
    category: "Photography",
    reason: "Deepen your photography skills with portrait techniques",
    matchScore: 82,
    triggers: ["Photography", "Art"],
  },
  {
    name: "Watercolor Painting",
    category: "Art",
    reason: "A relaxing creative outlet that pairs well with analytical hobbies",
    matchScore: 78,
    triggers: ["Coding", "Reading"],
  },
  {
    name: "Speed Reading",
    category: "Reading",
    reason: "Enhance your reading skills and absorb knowledge faster",
    matchScore: 80,
    triggers: ["Reading", "Language Learning"],
  },
  {
    name: "Meal Prep & Nutrition",
    category: "Cooking",
    reason: "Take your cooking to the next level with intentional meal planning",
    matchScore: 85,
    triggers: ["Cooking", "Fitness"],
  },
  {
    name: "Game Development",
    category: "Coding",
    reason: "Combine gaming passion with coding skills to build your own games",
    matchScore: 92,
    triggers: ["Gaming", "Coding"],
  },
  {
    name: "Creative Writing",
    category: "Writing",
    reason: "Channel your experiences into compelling stories",
    matchScore: 83,
    triggers: ["Writing", "Reading"],
  },
  {
    name: "Spanish",
    category: "Language Learning",
    reason: "One of the most useful second languages to learn",
    matchScore: 87,
    triggers: ["Language Learning", "Reading", "Writing"],
  },
  {
    name: "Rock Climbing",
    category: "Sports",
    reason: "An exciting full-body challenge for active hobbyists",
    matchScore: 86,
    triggers: ["Sports", "Fitness"],
  },
  {
    name: "Podcast Production",
    category: "Writing",
    reason: "Share your knowledge and passion with the world",
    matchScore: 79,
    triggers: ["Writing", "Music", "Coding"],
  },
];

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

router.get("/recommendations", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const userHobbies = await db
    .select({ name: hobbiesTable.name, category: hobbiesTable.category })
    .from(hobbiesTable)
    .where(eq(hobbiesTable.userId, userId));

  const userCategories = new Set(userHobbies.map((h) => h.category));
  const userNames = new Set(userHobbies.map((h) => h.name.toLowerCase()));

  if (userCategories.size === 0) {
    const defaults = RECOMMENDATION_RULES.slice(0, 4).map(({ name, category, reason, matchScore }) => ({
      name,
      category,
      reason,
      matchScore,
    }));
    res.json(defaults);
    return;
  }

  const scored = RECOMMENDATION_RULES
    .filter((r) => !userNames.has(r.name.toLowerCase()))
    .map((r) => {
      const matches = r.triggers.filter((t) => userCategories.has(t)).length;
      const score = matches > 0 ? r.matchScore + matches * 3 : Math.max(r.matchScore - 20, 40);
      return {
        name: r.name,
        category: r.category,
        reason: r.reason,
        matchScore: Math.min(score, 99),
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 5);

  res.json(scored);
});

export default router;
