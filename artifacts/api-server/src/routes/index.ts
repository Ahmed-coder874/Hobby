import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import hobbiesRouter from "./hobbies";
import progressRouter from "./progress";
import analyticsRouter from "./analytics";
import recommendationsRouter from "./recommendations";
import coachRouter from "./coach";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(hobbiesRouter);
router.use(progressRouter);
router.use(analyticsRouter);
router.use(recommendationsRouter);
router.use(coachRouter);

export default router;
