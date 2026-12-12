import pool from "../../src/config/db";

describe("Database Connection", () => {
  afterAll(async () => {
    await pool.end();
  });
  test("should connect to the database successfully", async () => {
    const client = await pool.connect();
    expect(client).toBeDefined();
    client.release();
  });

  test("should connect to the test database", async () => {
    const result = await pool.query(
      "SELECT current_database() AS name"
    );
    expect(result.rows[0].name).toBe("event_ticket_booking_test");
  });
});