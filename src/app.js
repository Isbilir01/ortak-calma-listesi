import { getMetrics } from "./utils/metrics.js";
import { requireAuth } from "./middlewares/auth.middleware.js";
import musicRoutes from "./routes/music.routes.js";
import authRoutes from "./routes/auth.routes.js";
import roomRoutes from "./routes/room.routes.js";
import userRoutes from "./routes/user.routes.js";
import express from "express";

const app = express();

app.use(express.json());
app.use("/api/music", musicRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/rooms", roomRoutes);

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Ortak Çalma Listesi ve Oylama Servisi",
        version: "1.0.0"
    });
});

app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});
if (process.env.NODE_ENV === "development") {
    app.get("/api/metrics", requireAuth, (req, res) => {
        res.json(getMetrics());
    });
}
export default app;