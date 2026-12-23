import { voteLimiter } from "../middlewares/rateLimit.middleware.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { Router } from "express";

import {
    createRoom,
    joinRoom
} from "../controllers/room.controller.js";

import {
    suggestTrack,
    getRankedPlaylist
} from "../controllers/suggestion.controller.js";

import {
    castVote,
    removeVote
} from "../controllers/vote.controller.js";

const router = Router();
router.use(requireAuth);

router.post("/", createRoom);

router.post("/join", joinRoom);

router.post("/:roomId/suggestions", suggestTrack);

router.post("/:roomId/suggestions/:suggestionId/votes", voteLimiter, castVote);

router.get("/:roomId/playlist", getRankedPlaylist);

router.delete("/:roomId/suggestions/:suggestionId/votes", voteLimiter, removeVote);

export default router;