// Создаёт базу данных app_db, если её ещё нет (для локального PostgreSQL). Таблицы приложение создаёт само при первом запросе.
import fs from "fs";
import pg from "pg";

let url = process.env.DATABASE_URL;
if (!url && fs.existsSync(".env")) {
  const m = fs.readFileSync(".env", "utf8").match(/^DATABASE_URL=(.+)$/m);
  if (m) url = m[1].trim().replace(/^["']|["']$/g, "");
}
url ||= "postgresql://postgres:postgres@127.0.0.1:5432/app_db";
const u = new URL(url);
const dbName = u.pathname.slice(1);
const admin = new URL(url);
admin.pathname = "/postgres";

async function tryConnect(retries) {
  for (let i = 0; i < retries; i++) {
    const c = new pg.Client({ connectionString: admin.toString() });
    try { await c.connect(); return c; } catch (e) {
      if (i === retries - 1) throw e;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}
try {
  const c = await tryConnect(30);
  const r = await c.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
  if (!r.rowCount) { await c.query(`CREATE DATABASE "${dbName.replace(/"/g, "")}"`); console.log("База данных создана:", dbName); }
  else console.log("База данных готова:", dbName);
  await c.end();
} catch (e) {
  console.error("Не удалось подключиться к PostgreSQL:", e.message);
  process.exit(1);
}
