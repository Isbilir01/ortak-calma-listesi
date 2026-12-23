import { notFound, errorHandler } from "./middlewares/error.middleware.js";
import cors from "cors";
import helmet from "helmet";
import { getMetrics } from "./utils/metrics.js";
import { requireAuth } from "./middlewares/auth.middleware.js";
import musicRoutes from "./routes/music.routes.js";
import authRoutes from "./routes/auth.routes.js";
import roomRoutes from "./routes/room.routes.js";
import userRoutes from "./routes/user.routes.js";
import express from "express";

const app = express();

app.disable("x-powered-by");

app.use(helmet({
    ...(process.env.NODE_ENV === "development" && {
        strictTransportSecurity: false,
        contentSecurityPolicy: {
            directives: {
                "upgrade-insecure-requests": null
            }
        }
    })
}));

const allowedOrigins = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["X-Cache"]
}));

app.use(express.json({ limit: "16kb" }));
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

app.use(notFound);
app.use(errorHandler);

export default app;