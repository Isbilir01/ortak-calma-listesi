import { musicLimiter } from "../middlewares/rateLimit.middleware.js";
import { Router } from "express";
import { searchMusic, importTrack, getMusicDetails } from "../controllers/music.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/search", requireAuth, musicLimiter, searchMusic);

router.post("/import", requireAuth, musicLimiter, importTrack);

router.get("/details/:externalId", requireAuth, musicLimiter, getMusicDetails);

export default router;