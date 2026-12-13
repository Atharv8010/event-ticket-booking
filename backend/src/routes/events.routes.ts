import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin } from "../middleware/require.admin";
import {
  createEventController,
  listEventsController,
   updateEventController,
} from "../controllers/events.controller";

const router = Router();

router.get("/", authenticate, listEventsController);
router.post("/", authenticate, requireAdmin, createEventController);
router.put("/:id", authenticate, requireAdmin, updateEventController);

export default router;