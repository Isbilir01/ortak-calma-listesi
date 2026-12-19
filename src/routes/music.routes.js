import { Router } from "express";
import { searchMusic, importTrack } from "../controllers/music.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/search", requireAuth, searchMusic);
router.post("/import", requireAuth, importTrack);

export default router;