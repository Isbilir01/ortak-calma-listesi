import { rateLimit } from "express-rate-limit";

const common = {
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Çok fazla istek gönderdiniz. Daha sonra tekrar deneyin."
    }
};

export const authLimiter = rateLimit({
    ...common,
    windowMs: 15 * 60 * 1000,
    limit: 10
});

export const voteLimiter = rateLimit({
    ...common,
    windowMs: 60 * 1000,
    limit: 10,
    keyGenerator: req => String(req.user.userId)
});

export const musicLimiter = rateLimit({
    ...common,
    windowMs: 60 * 1000,
    limit: 20,
    keyGenerator: req => String(req.user.userId)
});