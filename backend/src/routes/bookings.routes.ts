import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { myBookingsController } from "../controllers/bookings.controller";
import { cancelBookingController } from "../controllers/bookings.controller";

const router = Router();

router.get("/me", authenticate, myBookingsController);
router.post("/:id/cancel", authenticate, cancelBookingController);

export default router;