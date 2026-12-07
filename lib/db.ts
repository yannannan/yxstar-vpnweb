import mysql, { type PoolConnection, type ExecuteValues } from "mysql2/promise";

let pool: ReturnType<typeof mysql.createPool> | undefined;
function client() {
  if (pool) return pool;
  for (const key of ["MYSQL_HOST", "MYSQL_USER", "MYSQL_PASSWORD", "MYSQL_DATABASE"]) {
    if (!process.env[key]) throw new Error("数据库尚未配置：" + key);
  }
  pool = mysql.createPool({
    host: process.env.MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    connectionLimit: 10,
    waitForConnections: true,
    charset: "utf8mb4",
    timezone: "Z",
    dateStrings: true,
    decimalNumbers: false
  });
  return pool;
}
export type DbConnection = PoolConnection;
export async function rows<T>(sql: string, args: unknown[] = [], connection?: PoolConnection): Promise<T[]> {
  const [data] = await (connection || client()).execute(sql, args as ExecuteValues);
  return data as T[];
}
export async function execute(sql: string, args: unknown[] = [], connection?: PoolConnection) {
  const [data] = await (connection || client()).execute(sql, args as ExecuteValues);
  return data;
}
export async function transaction<T>(work: (c: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await client().getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally { conn.release(); }
}
export function utc(value: Date) { return value.toISOString().slice(0, 23).replace("T", " "); }
export function plusDays(from: Date, days: number) { return new Date(from.getTime() + days * 86400000); }
export function sqlDate(value: string | null): Date | null {
  if (!value) return null;
  return new Date(value.replace(" ", "T") + "Z");
}
