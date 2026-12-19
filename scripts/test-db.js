import pool from "../src/config/db.js";

try {
    const result = await pool.query(
        "SELECT current_database(), NOW()"
    );

    console.log("PostgreSQL bağlantısı başarılı!");
    console.log(result.rows[0]);

} catch (error) {
    console.error("Bağlantı hatası:", error.message);
    process.exitCode = 1;

} finally {
    await pool.end();
}