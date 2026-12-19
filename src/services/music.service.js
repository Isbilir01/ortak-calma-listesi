import { setTimeout as wait } from "node:timers/promises";

let queue = Promise.resolve();
let lastRequest = 0;

const requestItunes = (endpoint, params) => {
    const task = queue.then(async () => {
        await wait(Math.max(0, 3200 - (Date.now() - lastRequest)));

        lastRequest = Date.now();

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

    return task;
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