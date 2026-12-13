import "dotenv/config";
import bcrypt from "bcryptjs";
import pool from "../config/db";

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL ?? "admin@example.com").toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "admin12345";

const sampleEvents = [
  { code: "CONC-001", name: "Rock Night Live", venue: "City Arena", category: "concert", days: 7, price: 1200, seats: 150 },
  { code: "CONC-002", name: "Acoustic Evening", venue: "Blue Hall", category: "concert", days: 12, price: 800, seats: 80 },
  { code: "CONF-001", name: "DevCon 2027", venue: "Tech Park Auditorium", category: "conference", days: 20, price: 2500, seats: 300 },
  { code: "SPRT-001", name: "City Cup Final", venue: "National Stadium", category: "sports", days: 5, price: 500, seats: 500 },
  { code: "THTR-001", name: "The Last Act", venue: "Grand Theatre", category: "theatre", days: 9, price: 650, seats: 60 },
  { code: "THTR-002", name: "Comedy Hour", venue: "Laugh Club", category: "theatre", days: 3, price: 400, seats: 40 },
];

async function seed() {
  // Admin user (skipped if the email already exists)
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ('Admin', $1, $2, 'admin')
     ON CONFLICT (email) DO NOTHING`,
    [ADMIN_EMAIL, passwordHash]
  );

  // Sample events (skipped if the event code already exists)
  for (const e of sampleEvents) {
    await pool.query(
      `INSERT INTO events
         (event_code, name, venue, category, date_time, ticket_price, available_seats)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (event_code) DO NOTHING`,
      [e.code, e.name, e.venue, e.category, daysFromNow(e.days), e.price, e.seats]
    );
  }

  console.log(`Seeded. Admin login: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());