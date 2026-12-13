import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin } from "../middleware/require.admin";
import {
  createEventController,
  listEventsController,
  updateEventController,
  deleteEventController,
  addSeatsController,
} from "../controllers/events.controller";
import { bookTicketsController } from "../controllers/bookings.controller";

const router = Router();

router.get("/", authenticate, listEventsController);
router.post("/", authenticate, requireAdmin, createEventController);
router.put("/:id", authenticate, requireAdmin, updateEventController);
router.delete("/:id", authenticate, requireAdmin, deleteEventController);
router.post("/:id/add-seats", authenticate, requireAdmin, addSeatsController);
router.post("/:id/book", authenticate, bookTicketsController);


export default router;