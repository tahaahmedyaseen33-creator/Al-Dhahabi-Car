import { Router } from "express";
import { db } from "@workspace/db";
import { carsTable, contractsTable } from "@workspace/db";
import { eq, and, ne } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

// GET /api/cars
router.get("/", async (_req, res) => {
  try {
    const cars = await db.select().from(carsTable).orderBy(carsTable.createdAt);
    res.json(cars);
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// GET /api/cars/available - only متاحة
router.get("/available", async (_req, res) => {
  try {
    const cars = await db.select().from(carsTable).where(eq(carsTable.status, "متاحة")).orderBy(carsTable.carNo);
    res.json(cars);
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// GET /api/cars/:id
router.get("/:id", async (req, res) => {
  try {
    const [car] = await db.select().from(carsTable).where(eq(carsTable.id, Number(req.params.id)));
    if (!car) { res.status(404).json({ error: "السيارة غير موجودة" }); return; }
    res.json(car);
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// POST /api/cars
router.post("/", async (req, res) => {
  try {
    const { carNo, carModel, carType, carColor, chassisNo, annualNo, imageUrl, status } = req.body;
    const [car] = await db.insert(carsTable).values({
      carNo, carModel, carType, carColor, chassisNo, annualNo,
      imageUrl: imageUrl || null,
      status: status || "متاحة",
    }).returning();
    res.status(201).json(car);
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// PATCH /api/cars/:id
router.patch("/:id", async (req, res) => {
  try {
    const { carNo, carModel, carType, carColor, chassisNo, annualNo, imageUrl, status } = req.body;
    const [car] = await db.update(carsTable).set({
      carNo, carModel, carType, carColor, chassisNo, annualNo,
      imageUrl: imageUrl ?? undefined,
      status,
      updatedAt: new Date(),
    }).where(eq(carsTable.id, Number(req.params.id))).returning();
    if (!car) { res.status(404).json({ error: "السيارة غير موجودة" }); return; }
    res.json(car);
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// DELETE /api/cars/:id
router.delete("/:id", async (req, res) => {
  try {
    const carId = Number(req.params.id);
    // Check active contracts
    const activeContracts = await db.select().from(contractsTable)
      .where(and(eq(contractsTable.carId, carId), eq(contractsTable.status, "نشط")));
    if (activeContracts.length > 0) {
      res.status(409).json({ error: "لا يمكن حذف السيارة لأنها مرتبطة بعقد نشط" });
      return;
    }
    await db.delete(carsTable).where(eq(carsTable.id, carId));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

export default router;
