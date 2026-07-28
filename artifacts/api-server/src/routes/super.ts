import { Router } from "express";
import jwt from "jsonwebtoken";
import { db } from "@workspace/db";
import { subscriptionTable } from "@workspace/db";

const router = Router();

// ─── Super Admin credentials (server-side only) ───────────────────────────────
const SUPER_PHONE = "07819090033";
const SUPER_PASS = "taha10001000";
const SUPER_SECRET = (process.env.SESSION_SECRET || "yaqzah-secret-key") + "__super";

function signSuperToken(): string {
  return jwt.sign({ role: "superadmin" }, SUPER_SECRET, { expiresIn: "7d" });
}

function requireSuperAuth(req: any, res: any, next: any): void {
  const token = req.cookies?.supertoken;
  if (!token) { res.status(401).json({ error: "غير مصرح" }); return; }
  try {
    jwt.verify(token, SUPER_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "انتهت الجلسة" });
  }
}

// ─── Ensure subscription row exists ───────────────────────────────────────────
async function ensureSubscription() {
  const rows = await db.select().from(subscriptionTable).limit(1);
  if (rows.length === 0) {
    const endDate = new Date();
    endDate.setFullYear(endDate.getFullYear() + 1);
    await db.insert(subscriptionTable).values({ status: "active", startDate: new Date(), endDate });
  }
}

// POST /api/super/login
router.post("/login", async (req, res) => {
  const { phone, password } = req.body as { phone?: string; password?: string };
  if (!phone || !password || phone.trim() !== SUPER_PHONE || password.trim() !== SUPER_PASS) {
    res.status(401).json({ error: "بيانات الدخول غير صحيحة" });
    return;
  }
  const token = signSuperToken();
  res.cookie("supertoken", token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    secure: process.env.NODE_ENV === "production",
  });
  res.json({ ok: true });
});

// POST /api/super/logout
router.post("/logout", (_req, res) => {
  res.clearCookie("supertoken");
  res.json({ ok: true });
});

// GET /api/super/me
router.get("/me", requireSuperAuth, (_req, res) => {
  res.json({ ok: true, role: "superadmin" });
});

// GET /api/super/subscription
router.get("/subscription", requireSuperAuth, async (_req, res) => {
  try {
    await ensureSubscription();
    const [sub] = await db.select().from(subscriptionTable).limit(1);
    const now = new Date();
    const daysLeft = Math.ceil((sub.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const isExpired = now > sub.endDate;
    res.json({ ...sub, daysLeft, isExpired });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// POST /api/super/subscription/renew  — body: { months: 1|3|6|12 }
router.post("/subscription/renew", requireSuperAuth, async (req, res) => {
  const { months } = req.body as { months?: number };
  if (!months || ![1, 3, 6, 12].includes(months)) {
    res.status(400).json({ error: "مدة غير صحيحة" });
    return;
  }
  try {
    await ensureSubscription();
    const [sub] = await db.select().from(subscriptionTable).limit(1);
    const base = new Date() > sub.endDate ? new Date() : new Date(sub.endDate);
    base.setMonth(base.getMonth() + months);
    await db.update(subscriptionTable)
      .set({ endDate: base, status: "active", updatedAt: new Date() });
    const [updated] = await db.select().from(subscriptionTable).limit(1);
    const daysLeft = Math.ceil((updated.endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    res.json({ ...updated, daysLeft, isExpired: false });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// POST /api/super/subscription/stop
router.post("/subscription/stop", requireSuperAuth, async (_req, res) => {
  try {
    await ensureSubscription();
    await db.update(subscriptionTable)
      .set({ status: "stopped", updatedAt: new Date() });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// POST /api/super/subscription/activate
router.post("/subscription/activate", requireSuperAuth, async (_req, res) => {
  try {
    await ensureSubscription();
    await db.update(subscriptionTable)
      .set({ status: "active", updatedAt: new Date() });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// POST /api/super/subscription/set-date  — body: { endDate: "YYYY-MM-DD" }
router.post("/subscription/set-date", requireSuperAuth, async (req, res) => {
  const { endDate } = req.body as { endDate?: string };
  if (!endDate) { res.status(400).json({ error: "التاريخ مطلوب" }); return; }
  const parsed = new Date(endDate);
  if (isNaN(parsed.getTime())) { res.status(400).json({ error: "تاريخ غير صحيح" }); return; }
  try {
    await ensureSubscription();
    await db.update(subscriptionTable)
      .set({ endDate: parsed, status: "active", updatedAt: new Date() });
    const [updated] = await db.select().from(subscriptionTable).limit(1);
    const daysLeft = Math.ceil((updated.endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    res.json({ ...updated, daysLeft, isExpired: daysLeft < 0 });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// GET /api/super/subscription/public-status  (no auth — used by frontend login check)
router.get("/subscription/public-status", async (_req, res) => {
  try {
    await ensureSubscription();
    const [sub] = await db.select().from(subscriptionTable).limit(1);
    const now = new Date();
    const isExpired = now > sub.endDate;
    const active = sub.status === "active" && !isExpired;
    res.json({ active });
  } catch {
    res.json({ active: true }); // fail open so we don't block
  }
});

export default router;
