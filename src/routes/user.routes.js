import { authLimiter } from "../middlewares/rateLimit.middleware.js";
import { Router } from "express";
import { createUser } from "../controllers/user.controller.js";

const router = Router();

router.post("/", authLimiter, createUser);

export default router;