import { Router } from "express";
import { authenticateUser } from "../middleware/middleware";
import {
    createAppointment,
    getMyAppointments,
    getAppointmentById,
    updateAppointment,
    cancelAppointment,
    getAvailableSlots
} from "../controller/appointment.controller";

const router = Router();

router.use(authenticateUser);

// /available-slots must come BEFORE /:id
router.get("/available-slots", getAvailableSlots);

router.post("/", createAppointment);
router.get("/", getMyAppointments);
router.get("/:id", getAppointmentById);
router.put("/:id", updateAppointment);
router.patch("/:id/cancel", cancelAppointment);

export default router;