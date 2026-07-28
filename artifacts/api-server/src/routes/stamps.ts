import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { stampsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

// GET /api/stamps — return the single company stamp
router.get("/", async (_req: Request, res: Response) => {
  try {
    const [stamp] = await db.select().from(stampsTable).limit(1);
    if (!stamp) {
      res.status(404).json({ error: "لم يتم تعيين ختم بعد" });
      return;
    }
    res.json(stamp);
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// PATCH /api/stamps — replace stamp image
// Body: { imageUrl: string (Base64 data URL), name?: string }
// Storing Base64 directly in the DB makes the stamp URL self-contained:
// no file-system dependency, no proxy needed, works in print/PDF/deployed envs.
router.patch("/", async (req: Request, res: Response) => {
  try {
    const { imageUrl, name } = req.body as { imageUrl?: string; name?: string };

    const [existing] = await db.select().from(stampsTable).limit(1);

    if (!imageUrl) {
      if (!existing) {
        res.status(400).json({ error: "يرجى توفير صورة الختم" });
        return;
      }
      // No image supplied — just update the name if provided
      const [updated] = await db.update(stampsTable)
        .set({ name: name || existing.name, updatedAt: new Date() })
        .where(eq(stampsTable.id, existing.id))
        .returning();
      res.json(updated);
      return;
    }

    if (!existing) {
      const [created] = await db.insert(stampsTable).values({
        name: name || "ختم مكتب اليقظة",
        imageUrl,
        version: 1,
      }).returning();
      res.json(created);
    } else {
      const [updated] = await db.update(stampsTable)
        .set({ imageUrl, version: existing.version + 1, updatedAt: new Date() })
        .where(eq(stampsTable.id, existing.id))
        .returning();
      res.json(updated);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

export default router;
