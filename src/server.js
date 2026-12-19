import redis from "./config/redis.js";
import app from "./app.js";

const PORT = Number(process.env.PORT || 3000);
redis.connect()
    .then(() => console.log("Redis bağlantısı başarılı."))
    .catch(error => console.error("Redis bağlantı hatası:", error.message));
app.listen(PORT, "127.0.0.1", () => {
    console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});