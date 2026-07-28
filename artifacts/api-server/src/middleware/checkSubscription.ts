import { Request, Response, NextFunction } from "express";
import { db } from "@workspace/db";
import { subscriptionTable } from "@workspace/db";

export async function checkSubscription(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rows = await db.select().from(subscriptionTable).limit(1);
    if (rows.length === 0) {
      // No subscription row — create default active subscription (1 year)
      const endDate = new Date();
      endDate.setFullYear(endDate.getFullYear() + 1);
      await db.insert(subscriptionTable).values({ status: "active", startDate: new Date(), endDate });
      next();
      return;
    }
    const sub = rows[0];
    if (sub.status === "stopped") {
      res.status(403).json({ error: "subscription_expired", code: "SUBSCRIPTION_EXPIRED" });
      return;
    }
    if (new Date() > sub.endDate) {
      res.status(403).json({ error: "subscription_expired", code: "SUBSCRIPTION_EXPIRED" });
      return;
    }
    next();
  } catch {
    next(); // Don't block if DB check fails
  }
}
