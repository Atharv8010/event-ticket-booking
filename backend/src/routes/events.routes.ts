import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin } from "../middleware/require.admin";
import {
  createEventController,
  listEventsController,
} from "../controllers/events.controller";

const router = Router();

router.get("/", authenticate, listEventsController);
router.post("/", authenticate, requireAdmin, createEventController);

export default router;