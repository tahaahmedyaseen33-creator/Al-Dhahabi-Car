import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import carsRouter from "./cars.js";
import contractsRouter from "./contracts.js";
import reportsRouter from "./reports.js";
import uploadRouter from "./upload.js";
import expensesRouter from "./expenses.js";
import stampsRouter from "./stamps.js";
import superRouter from "./super.js";
import { checkSubscription } from "../middleware/checkSubscription.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/super", superRouter);
router.use("/auth", authRouter);

// All routes below require active subscription
router.use(checkSubscription);
router.use("/cars", carsRouter);
router.use("/contracts", contractsRouter);
router.use("/reports", reportsRouter);
router.use("/upload", uploadRouter);
router.use("/expenses", expensesRouter);
router.use("/stamps", stampsRouter);

export default router;
