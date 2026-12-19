import pool from "../config/db.js";
import { searchTracks, getTrackDetails } from "../services/music.service.js";
export const searchMusic = async (req, res) => {
    const { q } = req.query;

    if (
        typeof q !== "string" ||
        q.trim().length < 2 ||
        q.trim().length > 100
    ) {
        return res.status(400).json({
            message: "Arama metni 2-100 karakter arasında olmalıdır."
        });
    }

    try {
        const tracks = await searchTracks(q.trim());

        return res.status(200).json({
            query: q,
            count: tracks.length,
            tracks
        });

    } catch (error) {
        console.error(error.message);

        return res.status(503).json({
            message: "Müzik servisi geçici olarak kullanılamıyor."
        });
    }
};

export const importTrack = async (req, res) => {
    const { externalId } = req.body ?? {};

    if (
        typeof externalId !== "string" ||
        !/^\d{1,18}$/.test(externalId)
    ) {
        return res.status(400).json({
            message: "Geçersiz şarkı ID."
        });
    }

    try {
        const existing = await pool.query(
            `SELECT * FROM tracks
             WHERE provider = $1 AND external_id = $2`,
            ["itunes", externalId]
        );

        if (existing.rowCount > 0) {
            return res.status(200).json({
                message: "Şarkı zaten kayıtlı.",
                track: existing.rows[0]
            });
        }

        let track;

        try {
            track = await getTrackDetails(externalId);
        } catch (error) {
            return res.status(503).json({
                message: "Harici müzik servisine erişilemedi."
            });
        }

        if (!track) {
            return res.status(404).json({
                message: "Şarkı bulunamadı."
            });
        }

        const result = await pool.query(
            `INSERT INTO tracks
             (provider, external_id, title, artist,
              duration_ms, album_cover, store_url)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             ON CONFLICT (provider, external_id)
             DO UPDATE SET title = EXCLUDED.title
             RETURNING *`,
            [
                track.provider,
                track.external_id,
                track.title,
                track.artist,
                track.duration_ms,
                track.album_cover,
                track.store_url
            ]
        );

        return res.status(201).json({
            message: "Şarkı kaydedildi.",
            track: result.rows[0]
        });

    } catch (error) {
        console.error(error.message);

        return res.status(500).json({
            message: "Şarkı kaydedilemedi."
        });
    }
};