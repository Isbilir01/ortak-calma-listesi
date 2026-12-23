import { authLimiter } from "../middlewares/rateLimit.middleware.js";
import { Router } from "express";
import { login } from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/login", authLimiter, login);

router.get("/me", requireAuth, (req, res) => {
    res.status(200).json({
        userId: req.user.userId
    });
});

export default router;