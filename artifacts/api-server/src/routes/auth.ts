import { Router } from "express";
import bcrypt from "bcrypt";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { signToken, requireAuth } from "../middleware/auth.js";

const router = Router();

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { phone, password } = req.body as { phone?: string; password?: string };
    if (!phone || !password) {
      res.status(400).json({ error: "رقم الهاتف وكلمة المرور مطلوبان" });
      return;
    }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.phone, phone.trim()));
    if (!user) {
      res.status(401).json({ error: "رقم الهاتف أو كلمة المرور غير صحيحة" });
      return;
    }
    const ok = await bcrypt.compare(password.trim(), user.passwordHash);
    if (!ok) {
      res.status(401).json({ error: "رقم الهاتف أو كلمة المرور غير صحيحة" });
      return;
    }
    const token = signToken({ userId: user.id, phone: user.phone });
    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      secure: process.env.NODE_ENV === "production",
    });
    res.json({ ok: true, phone: user.phone });
  } catch (err) {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// POST /api/auth/logout
router.post("/logout", (_req, res) => {
  res.clearCookie("token");
  res.json({ ok: true });
});

// GET /api/auth/me
router.get("/me", requireAuth, (req, res) => {
  const user = (req as any).user;
  res.json({ phone: user.phone, userId: user.userId });
});

// PATCH /api/auth/update — change phone/password
router.patch("/update", requireAuth, async (req, res) => {
  const { phone, password, confirmPassword } = req.body as { phone?: string; password?: string; confirmPassword?: string };
  const currentUser = (req as any).user;
  try {
    if (!phone || phone.trim() === "") {
      res.status(400).json({ error: "رقم الهاتف مطلوب" });
      return;
    }
    if (password && password !== confirmPassword) {
      res.status(400).json({ error: "كلمتا المرور غير متطابقتان" });
      return;
    }
    if (password && password.length < 6) {
      res.status(400).json({ error: "كلمة المرور يجب أن تكون 6 أحرف على الأقل" });
      return;
    }
    const updates: { phone?: string; passwordHash?: string; updatedAt: Date } = {
      updatedAt: new Date(),
      phone: phone.trim(),
    };
    if (password) {
      updates.passwordHash = await bcrypt.hash(password.trim(), 12);
    }
    await db.update(usersTable).set(updates).where(eq(usersTable.id, currentUser.userId));
    const newToken = signToken({ userId: currentUser.userId, phone: phone.trim() });
    res.cookie("token", newToken, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      secure: process.env.NODE_ENV === "production",
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

export default router;
