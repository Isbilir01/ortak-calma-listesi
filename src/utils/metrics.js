const cache = {
    search: { hit: 0, miss: 0, bypass: 0 },
    track: { hit: 0, miss: 0, bypass: 0 },
    playlist: { hit: 0, miss: 0, bypass: 0 }
};

const externalApi = {
    search: 0,
    lookup: 0
};

let rankingQueries = 0;

export const recordCache = (key, status) => {
    const type = key.startsWith("playlist:")
        ? "playlist"
        : key.includes(":search:") ? "search" : "track";

    cache[type][status.toLowerCase()]++;
};

export const recordExternalCall = (endpoint) => {
    externalApi[endpoint]++;
};

export const recordRankingQuery = () => {
    rankingQueries++;
};

export const getMetrics = () => ({
    cache: Object.fromEntries(
        Object.entries(cache).map(([type, stats]) => [
            type,
            {
                ...stats,
                hit_rate_percent: stats.hit + stats.miss > 0
                    ? Number((stats.hit / (stats.hit + stats.miss) * 100).toFixed(2))
                    : null
            }
        ])
    ),
    external_api_calls: {
        ...externalApi,
        total: externalApi.search + externalApi.lookup
    },
    ranking_queries: rankingQueries
});