import { recordCache } from "../utils/metrics.js";
import redis from "../config/redis.js";

export const readCache = async (key) => {
    const finish = (status, data = null) => {
        recordCache(key, status);
        return { status, data };
    };

    if (process.env.CACHE_ENABLED === "false" || !redis.isReady) {
        return finish("BYPASS");
    }

    try {
        const value = await redis.get(key);

        if (value !== null) {
            return finish("HIT", JSON.parse(value));
        }

        return finish("MISS");

    } catch (error) {
        return finish("BYPASS");
    }
};

export const writeCache = async (key, data, ttl) => {
    if (process.env.CACHE_ENABLED === "false" || !redis.isReady) return;

    try {
        await redis.set(key, JSON.stringify(data), {
            EX: ttl
        });
    } catch (error) {
        console.error("Cache yazma hatası:", error.message);
    }
};