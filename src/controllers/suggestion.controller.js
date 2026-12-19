import pool from "../config/db.js";

export const suggestTrack = async (req, res) => {
    const roomId = Number(req.params.roomId);
    const { trackId } = req.body ?? {};
    const userId = req.user.userId;

    const validId = (id) =>
        Number.isInteger(id) && id > 0 && id <= 2147483647;

    if (![roomId, trackId, userId].every(validId)) {
        return res.status(400).json({
            message: "Geçersiz ID bilgisi."
        });
    }

    try {
        const result = await pool.query(
            `INSERT INTO suggestions (room_id, track_id, suggested_by)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [roomId, trackId, userId]
        );

        return res.status(201).json({
            message: "Şarkı listeye eklendi.",
            suggestion: result.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                message: "Bu şarkı zaten odada mevcut."
            });
        }

        if (error.code === "23503") {
            return res.status(400).json({
                message: "Şarkı bulunamadı veya oda üyesi değilsiniz."
            });
        }

        console.error(error);

        return res.status(500).json({
            message: "Şarkı eklenemedi."
        });
    }
};

export const getRankedPlaylist = async (req, res) => {
    const roomId = Number(req.params.roomId);

    if (
        !Number.isInteger(roomId) ||
        roomId <= 0 ||
        roomId > 2147483647
    ) {
        return res.status(400).json({
            message: "Geçersiz oda ID."
        });
    }

    try {
        // Oda üyeliği kontrolü
        const membership = await pool.query(
            `SELECT 1 FROM room_members
             WHERE room_id = $1 AND user_id = $2`,
            [roomId, req.user.userId]
        );

        if (membership.rowCount === 0) {
            return res.status(403).json({
                message: "Bu odanın üyesi değilsiniz."
            });
        }

        // Şarkıları oy sayılarına göre sırala
        const result = await pool.query(
            `SELECT
                s.id AS suggestion_id,
                t.id AS track_id,
                t.title,
                t.artist,
                t.album_cover,
                t.duration_ms,
                COUNT(v.user_id)::INTEGER AS vote_count
             FROM suggestions s
             JOIN tracks t ON s.track_id = t.id
             LEFT JOIN votes v ON s.id = v.suggestion_id
             WHERE s.room_id = $1
             GROUP BY s.id, t.id
             ORDER BY vote_count DESC, s.created_at ASC, s.id ASC`,
            [roomId]
        );

        return res.status(200).json({
            roomId,
            playlist: result.rows
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Liste getirilemedi."
        });
    }
};