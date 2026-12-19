import pool from "../config/db.js";

export const castVote = async (req, res) => {
    const roomId = Number(req.params.roomId);
    const suggestionId = Number(req.params.suggestionId);
    const { userId } = req.body ?? {};

    const validId = (id) =>
        Number.isInteger(id) && id > 0 && id <= 2147483647;

    if (![roomId, suggestionId, userId].every(validId)) {
        return res.status(400).json({
            message: "Geçersiz ID bilgisi."
        });
    }

    try {
        const result = await pool.query(
            `INSERT INTO votes (suggestion_id, room_id, user_id)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [suggestionId, roomId, userId]
        );

        return res.status(201).json({
            message: "Oy başarıyla kaydedildi.",
            vote: result.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                message: "Bu şarkıya zaten oy verdiniz."
            });
        }

        if (error.code === "23503") {
            return res.status(400).json({
                message: "Öneri bulunamadı veya oda üyesi değilsiniz."
            });
        }

        return res.status(500).json({
            message: "Oy kaydedilemedi."
        });
    }
};

export const removeVote = async (req, res) => {
    const roomId = Number(req.params.roomId);
    const suggestionId = Number(req.params.suggestionId);
    const { userId } = req.body ?? {};

    const validId = (id) =>
        Number.isInteger(id) && id > 0 && id <= 2147483647;

    if (![roomId, suggestionId, userId].every(validId)) {
        return res.status(400).json({
            message: "Geçersiz ID bilgisi."
        });
    }

    try {
        const result = await pool.query(
            `DELETE FROM votes
             WHERE room_id = $1
             AND suggestion_id = $2
             AND user_id = $3
             RETURNING *`,
            [roomId, suggestionId, userId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: "Geri alınabilecek oy bulunamadı."
            });
        }

        return res.status(200).json({
            message: "Oy başarıyla geri alındı."
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Oy geri alınamadı."
        });
    }
};