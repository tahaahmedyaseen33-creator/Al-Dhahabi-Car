import { Router } from "express";
import { db } from "@workspace/db";
import { contractsTable, carsTable } from "@workspace/db";
import { eq, and, ne, sql } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

function generateContractNo(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `YQ-${y}${m}${d}-${rand}`;
}

// GET /api/contracts
router.get("/", async (req, res) => {
  try {
    const contracts = await db.select().from(contractsTable).orderBy(sql`${contractsTable.createdAt} DESC`);
    res.json(contracts);
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// GET /api/contracts/stats/summary  — must be before /:id
router.get("/stats/summary", async (_req, res) => {
  try {
    const allContracts = await db.select().from(contractsTable);
    const allCars = await db.select().from(carsTable);
    const active = allContracts.filter(c => c.status === "نشط");
    const totalRental = allContracts.reduce((sum, c) => {
      const amt = parseFloat(c.rentalAmount.replace(/[^0-9.]/g, "")) || 0;
      return sum + amt;
    }, 0);
    res.json({
      totalCars: allCars.length,
      availableCars: allCars.filter(c => c.status === "متاحة").length,
      rentedCars: allCars.filter(c => c.status === "مؤجرة").length,
      activeContracts: active.length,
      totalRental,
    });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// GET /api/contracts/:id
router.get("/:id", async (req, res) => {
  try {
    const [contract] = await db.select().from(contractsTable).where(eq(contractsTable.id, Number(req.params.id)));
    if (!contract) { res.status(404).json({ error: "العقد غير موجود" }); return; }
    res.json(contract);
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// POST /api/contracts
router.post("/", async (req, res) => {
  try {
    const body = req.body;
    const contractNo = generateContractNo();
    const [contract] = await db.insert(contractsTable).values({
      contractNo,
      status: body.status || "نشط",
      contractDate: body.contractDate || "",
      name: body.name || "",
      nationality: body.nationality || "",
      birthPlace: body.birthPlace || "",
      birthDate: body.birthDate || "",
      maritalStatus: body.maritalStatus || "",
      address: body.address || "",
      mahalla: body.mahalla || "",
      zuqaq: body.zuqaq || "",
      dar: body.dar || "",
      residenceCardNo: body.residenceCardNo || "",
      nearestPoint: body.nearestPoint || "",
      phone: body.phone || "",
      nationalId: body.nationalId || "",
      issueAuthority: body.issueAuthority || "",
      licenseIssueDate: body.licenseIssueDate || "",
      licenseExpiry: body.licenseExpiry || "",
      carNo: body.carNo || "",
      carModel: body.carModel || "",
      carType: body.carType || "",
      carColor: body.carColor || "",
      chassisNo: body.chassisNo || "",
      annualNo: body.annualNo || "",
      carId: body.carId || null,
      rentalDuration: body.rentalDuration || "",
      rentalAmount: body.rentalAmount || "",
      departureTime: body.departureTime || "",
      returnTime: body.returnTime || "",
      departureDate: body.departureDate || "",
      returnDate: body.returnDate || "",
      clientPhotoUrl: body.clientPhotoUrl || null,
      idFrontUrl: body.idFrontUrl || null,
      idBackUrl: body.idBackUrl || null,
      residenceFrontUrl: body.residenceFrontUrl || null,
      residenceBackUrl: body.residenceBackUrl || null,
      stampInstances: body.stampInstances || null,
    }).returning();

    // If active contract, mark car as مؤجرة
    if (contract.status === "نشط" && contract.carId) {
      await db.update(carsTable).set({ status: "مؤجرة", updatedAt: new Date() })
        .where(eq(carsTable.id, contract.carId));
    }

    res.status(201).json(contract);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// PATCH /api/contracts/:id
router.patch("/:id", async (req, res) => {
  try {
    const body = req.body;
    const contractId = Number(req.params.id);

    const [existing] = await db.select().from(contractsTable).where(eq(contractsTable.id, contractId));
    if (!existing) { res.status(404).json({ error: "العقد غير موجود" }); return; }

    const [contract] = await db.update(contractsTable).set({
      status: body.status ?? existing.status,
      contractDate: body.contractDate ?? existing.contractDate,
      name: body.name ?? existing.name,
      nationality: body.nationality ?? existing.nationality,
      birthPlace: body.birthPlace ?? existing.birthPlace,
      birthDate: body.birthDate ?? existing.birthDate,
      maritalStatus: body.maritalStatus ?? existing.maritalStatus,
      address: body.address ?? existing.address,
      mahalla: body.mahalla ?? existing.mahalla,
      zuqaq: body.zuqaq ?? existing.zuqaq,
      dar: body.dar ?? existing.dar,
      residenceCardNo: body.residenceCardNo ?? existing.residenceCardNo,
      nearestPoint: body.nearestPoint ?? existing.nearestPoint,
      phone: body.phone ?? existing.phone,
      nationalId: body.nationalId ?? existing.nationalId,
      issueAuthority: body.issueAuthority ?? existing.issueAuthority,
      licenseIssueDate: body.licenseIssueDate ?? existing.licenseIssueDate,
      licenseExpiry: body.licenseExpiry ?? existing.licenseExpiry,
      carNo: body.carNo ?? existing.carNo,
      carModel: body.carModel ?? existing.carModel,
      carType: body.carType ?? existing.carType,
      carColor: body.carColor ?? existing.carColor,
      chassisNo: body.chassisNo ?? existing.chassisNo,
      annualNo: body.annualNo ?? existing.annualNo,
      carId: body.carId !== undefined ? (body.carId || null) : existing.carId,
      rentalDuration: body.rentalDuration ?? existing.rentalDuration,
      rentalAmount: body.rentalAmount ?? existing.rentalAmount,
      departureTime: body.departureTime ?? existing.departureTime,
      returnTime: body.returnTime ?? existing.returnTime,
      departureDate: body.departureDate ?? existing.departureDate,
      returnDate: body.returnDate ?? existing.returnDate,
      clientPhotoUrl: body.clientPhotoUrl !== undefined ? (body.clientPhotoUrl || null) : existing.clientPhotoUrl,
      idFrontUrl: body.idFrontUrl !== undefined ? (body.idFrontUrl || null) : existing.idFrontUrl,
      idBackUrl: body.idBackUrl !== undefined ? (body.idBackUrl || null) : existing.idBackUrl,
      residenceFrontUrl: body.residenceFrontUrl !== undefined ? (body.residenceFrontUrl || null) : existing.residenceFrontUrl,
      residenceBackUrl: body.residenceBackUrl !== undefined ? (body.residenceBackUrl || null) : existing.residenceBackUrl,
      stampInstances: body.stampInstances !== undefined ? (body.stampInstances || null) : existing.stampInstances,
      updatedAt: new Date(),
    }).where(eq(contractsTable.id, contractId)).returning();

    // Handle car status when contract status changes
    if (contract.carId) {
      if (contract.status === "نشط") {
        await db.update(carsTable).set({ status: "مؤجرة", updatedAt: new Date() })
          .where(eq(carsTable.id, contract.carId));
      } else {
        const otherActive = await db.select().from(contractsTable)
          .where(and(
            eq(contractsTable.carId, contract.carId),
            eq(contractsTable.status, "نشط"),
            ne(contractsTable.id, contractId)
          ));
        if (otherActive.length === 0) {
          await db.update(carsTable).set({ status: "متاحة", updatedAt: new Date() })
            .where(eq(carsTable.id, contract.carId));
        }
      }
    }

    res.json(contract);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// DELETE /api/contracts/:id
router.delete("/:id", async (req, res) => {
  try {
    const contractId = Number(req.params.id);
    const [contract] = await db.select().from(contractsTable).where(eq(contractsTable.id, contractId));
    if (!contract) { res.status(404).json({ error: "العقد غير موجود" }); return; }

    await db.delete(contractsTable).where(eq(contractsTable.id, contractId));

    if (contract.carId) {
      const otherActive = await db.select().from(contractsTable)
        .where(and(eq(contractsTable.carId, contract.carId), eq(contractsTable.status, "نشط")));
      if (otherActive.length === 0) {
        await db.update(carsTable).set({ status: "متاحة", updatedAt: new Date() })
          .where(eq(carsTable.id, contract.carId));
      }
    }
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// DELETE /api/contracts — delete all
router.delete("/", async (_req, res) => {
  try {
    await db.delete(contractsTable);
    await db.update(carsTable).set({ status: "متاحة", updatedAt: new Date() }).where(eq(carsTable.status, "مؤجرة"));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

export default router;
