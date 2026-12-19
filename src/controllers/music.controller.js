import { readCache, writeCache } from "../services/cache.service.js";
import pool from "../config/db.js";
import { searchTracks, getCachedTrackDetails } from "../services/music.service.js";
export const searchMusic = async (req, res) => {
    const start = performance.now();
    const { q } = req.query;

    if (
        typeof q !== "string" ||
        q.trim().length < 2 ||
        q.trim().length > 100
    ) {
        return res.status(400).json({
            message: "Geçersiz arama metni."
        });
    }

    const query = q.trim().toLowerCase();
    const cacheKey = `music:itunes:search:TR:${query}`;

    try {
        const cached = await readCache(cacheKey);

        let tracks = cached.data;
        let apiCalls = 0;

        if (cached.status !== "HIT") {
            tracks = await searchTracks(query);
            apiCalls = 1;

            await writeCache(cacheKey, tracks, 86400);
        }

        res.set("X-Cache", cached.status);

        return res.status(200).json({
            query,
            count: tracks.length,
            cache_status: cached.status,
            response_time_ms: Number(
                (performance.now() - start).toFixed(2)
            ),
            external_api_calls: apiCalls,
            tracks
        });

    } catch (error) {
        console.error(error.message);

        return res.status(503).json({
            message: "Müzik servisine erişilemedi."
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
            const details = await getCachedTrackDetails(externalId);
            track = details.track;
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

export const getMusicDetails = async (req, res) => {
    const start = performance.now();
    const { externalId } = req.params;

    if (!/^\d{1,18}$/.test(externalId)) {
        return res.status(400).json({
            message: "Geçersiz şarkı ID."
        });
    }

    try {
        const details = await getCachedTrackDetails(externalId);

        if (!details.track) {
            return res.status(404).json({
                message: "Şarkı bulunamadı."
            });
        }

        res.set("X-Cache", details.cache_status);

        return res.status(200).json({
            ...details,
            response_time_ms: Number(
                (performance.now() - start).toFixed(2)
            )
        });

    } catch (error) {
        return res.status(503).json({
            message: "Müzik servisine erişilemedi."
        });
    }
};