import redis from "../src/config/redis.js";

try {
    await redis.connect();

    console.log("Bağlantı:", await redis.ping());

    await redis.set("playlist:test", "Hello Redis", {
        EX: 15
    });

    console.log("Değer:", await redis.get("playlist:test"));
    console.log("TTL:", await redis.ttl("playlist:test"));

    await redis.del("playlist:test");

} catch (error) {
    console.error(error.message);
    process.exitCode = 1;

} finally {
    if (redis.isOpen) {
        await redis.close();
    }
}