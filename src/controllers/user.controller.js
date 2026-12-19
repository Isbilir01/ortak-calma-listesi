import pool from "../config/db.js";
import bcrypt from "bcryptjs";

export const createUser = async (req, res) => {
    try {
        const { username, email, password } = req.body ?? {};

        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "Tüm alanlar zorunludur."
            });
        }

        if (
            username.trim().length < 3 ||
            username.trim().length > 50 ||
            email.length > 255 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Geçersiz kullanıcı adı, e-posta veya parola."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const result = await pool.query(
            `INSERT INTO users (username, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, username, email, created_at`,
            [username.trim(), email.toLowerCase(), passwordHash]
        );

        return res.status(201).json({
            message: "Kullanıcı oluşturuldu.",
            user: result.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                message: "Kullanıcı adı veya e-posta zaten kayıtlı."
            });
        }

        return res.status(500).json({
            message: "Sunucu hatası."
        });
    }
};