import express from "express";
import authRoutes from "./routes/auth.routes";
import eventsRoutes from "./routes/events.routes";

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use("/api/auth", authRoutes);
  app.use("/api/events", eventsRoutes);

  app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
  });

  return app;
}