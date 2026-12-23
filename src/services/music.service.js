import { setTimeout as wait } from "node:timers/promises";
import { readCache, writeCache } from "./cache.service.js";
import { recordExternalCall } from "../utils/metrics.js";

let queue = Promise.resolve();
let lastRequest = 0;
let pendingRequests = 0;

const requestItunes = (endpoint, params) => {
    if (pendingRequests >= 5) {
        return Promise.reject(new Error("API istek kuyruğu dolu."));
    }

    pendingRequests++;

    const task = queue.then(async () => {
        await wait(Math.max(0, 3200 - (Date.now() - lastRequest)));

        lastRequest = Date.now();

        recordExternalCall(endpoint);

        const response = await fetch(
            `https://itunes.apple.com/${endpoint}?${new URLSearchParams(params)}`,
            { signal: AbortSignal.timeout(8000) }
        );

        if (!response.ok) {
            throw new Error(`iTunes API hatası: ${response.status}`);
        }

        return response.json();
    });

    queue = task.catch(() => {});

    return task.finally(() => {
        pendingRequests--;
    });
};

const formatTrack = (track) => ({
    provider: "itunes",
    external_id: String(track.trackId),
    title: track.trackName,
    artist: track.artistName,
    duration_ms: track.trackTimeMillis || null,
    album_cover: null,
    store_url: track.trackViewUrl || null
});

export const searchTracks = async (query) => {
    const data = await requestItunes("search", {
        term: query,
        country: "TR",
        media: "music",
        entity: "song",
        limit: "10"
    });

    return data.results
        .filter(track => track.kind === "song")
        .map(formatTrack);
};

export const getTrackDetails = async (externalId) => {
    const data = await requestItunes("lookup", {
        id: externalId,
        country: "TR"
    });

    const track = data.results.find(
        item => item.kind === "song"
            && String(item.trackId) === String(externalId)
    );

    return track ? formatTrack(track) : null;
};

export const getCachedTrackDetails = async (externalId) => {
    const cacheKey = `music:itunes:track:TR:${externalId}`;
    const cached = await readCache(cacheKey);

    if (cached.status === "HIT") {
        return {
            track: cached.data,
            cache_status: "HIT",
            external_api_calls: 0
        };
    }

    const track = await getTrackDetails(externalId);

    if (track) {
        await writeCache(cacheKey, track, 604800);
    }

    return {
        track,
        cache_status: cached.status,
        external_api_calls: 1
    };
};