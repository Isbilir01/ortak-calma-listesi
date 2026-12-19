import { createClient } from "redis";

const redis = createClient({
    url: process.env.REDIS_URL,
    disableOfflineQueue: true,
    socket: {
        connectTimeout: 3000,
        reconnectStrategy: retries =>
            retries >= 3 ? false : 500
    }
});

redis.on("error", (error) => {
    console.error("Redis hatası:", error.message);
});

export default redis;