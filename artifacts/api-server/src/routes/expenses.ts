import { Router } from "express";
import { db } from "@workspace/db";
import { expensesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

// GET /api/expenses
router.get("/", async (_req, res) => {
  try {
    const rows = await db.select().from(expensesTable).orderBy(sql`${expensesTable.createdAt} DESC`);
    res.json(rows);
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// POST /api/expenses
router.post("/", async (req, res) => {
  try {
    const { amount, notes, date } = req.body;
    const [row] = await db.insert(expensesTable).values({
      amount: String(amount || ""),
      notes: String(notes || ""),
      date: String(date || ""),
    }).returning();
    res.json(row);
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// PATCH /api/expenses/:id
router.patch("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { amount, notes, date } = req.body;
    const updates: Record<string, string | Date> = { updatedAt: new Date() };
    if (amount !== undefined) updates.amount = String(amount);
    if (notes !== undefined) updates.notes = String(notes);
    if (date !== undefined) updates.date = String(date);
    const [row] = await db.update(expensesTable).set(updates).where(eq(expensesTable.id, id)).returning();
    if (!row) return res.status(404).json({ error: "المصروف غير موجود" });
    res.json(row);
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// DELETE /api/expenses/:id
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(expensesTable).where(eq(expensesTable.id, id));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

export default router;
