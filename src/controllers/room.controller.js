import pool from "../config/db.js";
import { randomBytes } from "node:crypto";

export const createRoom = async (req, res) => {
    const { name } = req.body ?? {};
    const ownerId = req.user.userId;

    if (
        typeof name !== "string" ||
        !name.trim() ||
        /[<>\u0000-\u001F\u007F]/.test(name) ||
        name.trim().length > 100 ||
        !Number.isInteger(ownerId) ||
        ownerId <= 0 ||
        ownerId > 2147483647
    ) {
        return res.status(400).json({
            message: "Geçersiz oda adı veya kullanıcı ID."
        });
    }

    let client;

    try {
        client = await pool.connect();

        await client.query("BEGIN");

        const joinCode = randomBytes(6)
            .toString("hex")
            .toUpperCase();

        const result = await client.query(
            `INSERT INTO rooms (name, owner_id, join_code)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [name.trim(), ownerId, joinCode]
        );

        const room = result.rows[0];

        await client.query(
            `INSERT INTO room_members (room_id, user_id)
             VALUES ($1, $2)`,
            [room.id, ownerId]
        );

        await client.query("COMMIT");

        return res.status(201).json({
            message: "Oda oluşturuldu.",
            room
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => { });
        }

        if (error.code === "23503") {
            return res.status(404).json({
                message: "Kullanıcı bulunamadı."
            });
        }

        return res.status(500).json({
            message: "Oda oluşturulamadı."
        });

    } finally {
        if (client) client.release();
    }
};

export const joinRoom = async (req, res) => {
    const { joinCode } = req.body ?? {};
    const userId = req.user.userId;

    if (
        typeof joinCode !== "string" ||
        !/^[A-Fa-f0-9]{12}$/.test(joinCode.trim()) ||
        !Number.isInteger(userId) ||
        userId <= 0 ||
        userId > 2147483647
    ) {
        return res.status(400).json({
            message: "Geçersiz katılım kodu veya kullanıcı ID."
        });
    }

    try {
        const result = await pool.query(
            "SELECT id, name FROM rooms WHERE join_code = $1",
            [joinCode.trim().toUpperCase()]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Oda bulunamadı."
            });
        }

        const room = result.rows[0];

        const membership = await pool.query(
            `INSERT INTO room_members (room_id, user_id)
             VALUES ($1, $2)
             ON CONFLICT (room_id, user_id) DO NOTHING
             RETURNING *`,
            [room.id, userId]
        );

        if (membership.rows.length === 0) {
            return res.status(409).json({
                message: "Zaten bu odanın üyesisiniz."
            });
        }

        return res.status(201).json({
            message: "Odaya başarıyla katıldınız.",
            room
        });

    } catch (error) {
        if (error.code === "23503") {
            return res.status(404).json({
                message: "Kullanıcı veya oda bulunamadı."
            });
        }

        return res.status(500).json({
            message: "Odaya katılma işlemi başarısız."
        });
    }
};