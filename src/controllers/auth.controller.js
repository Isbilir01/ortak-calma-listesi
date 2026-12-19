import pool from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const login = async (req, res) => {
    const { email, password } = req.body ?? {};

    if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        !email.trim() ||
        !password ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        return res.status(400).json({
            message: "Geçerli e-posta ve parola gereklidir."
        });
    }

    try {
        const result = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email.trim().toLowerCase()]
        );

        const user = result.rows[0];

        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({
                message: "E-posta veya parola hatalı."
            });
        }

        const token = jwt.sign(
            { userId: user.id },
            process.env.JWT_SECRET,
            { algorithm: "HS256", expiresIn: "2h" }
        );

        return res.status(200).json({
            message: "Giriş başarılı.",
            token,
            user: {
                id: user.id,
                username: user.username
            }
        });

    } catch (error) {
        console.error(error.message);

        return res.status(500).json({
            message: "Giriş işlemi başarısız."
        });
    }
};