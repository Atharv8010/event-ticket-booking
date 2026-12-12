import pool from "../../src/config/db";

export async function clearTables(): Promise<void> {
  await pool.query(
    "TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE"
  );
}