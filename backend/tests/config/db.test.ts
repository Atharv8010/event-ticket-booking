import pool from "../../src/config/db";

describe("Database Connection", () => {
  test("should connect to the database successfully", async () => {
    const client = await pool.connect();
    expect(client).toBeDefined();
    client.release();
  });
});
