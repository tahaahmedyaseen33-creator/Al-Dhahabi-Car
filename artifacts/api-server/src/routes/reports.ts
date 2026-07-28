import { Router } from "express";
import { db } from "@workspace/db";
import { contractsTable, carsTable, expensesTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

// GET /api/reports?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get("/", async (req, res) => {
  try {
    const { from, to } = req.query as { from?: string; to?: string };

    // Filter contracts by date range
    let contracts = await db.select().from(contractsTable).orderBy(sql`${contractsTable.createdAt} DESC`);
    if (from) {
      const fromDate = new Date(from);
      contracts = contracts.filter(c => new Date(c.createdAt) >= fromDate);
    }
    if (to) {
      const toDate = new Date(to);
      toDate.setHours(23, 59, 59, 999);
      contracts = contracts.filter(c => new Date(c.createdAt) <= toDate);
    }

    // Filter expenses by date range
    let expenses = await db.select().from(expensesTable).orderBy(sql`${expensesTable.createdAt} DESC`);
    if (from) {
      const fromDate = new Date(from);
      expenses = expenses.filter(e => new Date(e.createdAt) >= fromDate);
    }
    if (to) {
      const toDate = new Date(to);
      toDate.setHours(23, 59, 59, 999);
      expenses = expenses.filter(e => new Date(e.createdAt) <= toDate);
    }

    const allCars = await db.select().from(carsTable);

    const totalRental = contracts.reduce((sum, c) => {
      return sum + (parseFloat(c.rentalAmount.replace(/[^0-9.]/g, "")) || 0);
    }, 0);

    const totalExpenses = expenses.reduce((sum, e) => {
      return sum + (parseFloat(e.amount.replace(/[^0-9.]/g, "")) || 0);
    }, 0);

    // Per-car stats: group contracts by carNo
    const carStatsMap: Record<string, { carNo: string; carType: string; carModel: string; count: number; totalRental: number }> = {};
    for (const c of contracts) {
      if (!c.carNo) continue;
      if (!carStatsMap[c.carNo]) {
        carStatsMap[c.carNo] = { carNo: c.carNo, carType: c.carType, carModel: c.carModel, count: 0, totalRental: 0 };
      }
      carStatsMap[c.carNo].count++;
      carStatsMap[c.carNo].totalRental += parseFloat(c.rentalAmount.replace(/[^0-9.]/g, "")) || 0;
    }
    const carStats = Object.values(carStatsMap).sort((a, b) => b.totalRental - a.totalRental);

    res.json({
      contracts,
      expenses,
      carStats,
      summary: {
        total: contracts.length,
        active: contracts.filter(c => c.status === "نشط").length,
        finished: contracts.filter(c => c.status === "منتهٍ").length,
        cancelled: contracts.filter(c => c.status === "ملغى").length,
        draft: contracts.filter(c => c.status === "مسودة").length,
        rentedCars: allCars.filter(c => c.status === "مؤجرة").length,
        availableCars: allCars.filter(c => c.status === "متاحة").length,
        totalRental,
        totalExpenses,
        netProfit: totalRental - totalExpenses,
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

export default router;
