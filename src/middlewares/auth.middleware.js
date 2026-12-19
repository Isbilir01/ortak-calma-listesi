import jwt from "jsonwebtoken";

export const requireAuth = (req, res, next) => {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Giriş yapmanız gerekiyor."
        });
    }

    const token = authorization.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        if (!Number.isInteger(decoded.userId) || decoded.userId <= 0) {
            return res.status(401).json({
                message: "Geçersiz kullanıcı kimliği."
            });
        }

        req.user = decoded;

    } catch (error) {
        return res.status(401).json({
            message: "Token geçersiz veya süresi dolmuş."
        });
    }

    next();
};