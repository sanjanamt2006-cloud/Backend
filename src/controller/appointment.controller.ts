import { Response } from "express";
import mongoose from "mongoose";
import Appointment from "../model/appointment.model";
import { AuthenticatedRequest } from "../middleware/middleware";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const ALL_SLOTS = ["09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00"];

// Returns an error message, or null if date and time are valid and in the future
const checkDateTime = (date: unknown, timeSlot: unknown): string | null => {
    if (typeof date !== "string" || typeof timeSlot !== "string") {
        return "date and timeSlot are required";
    }
    if (!DATE_REGEX.test(date) || !TIME_REGEX.test(timeSlot)) {
        return "date must be YYYY-MM-DD and timeSlot must be HH:mm";
    }
    const slotTime = new Date(`${date}T${timeSlot}:00`);
    if (isNaN(slotTime.getTime())) {
        return "Invalid date or time";
    }
    if (slotTime <= new Date()) {
        return "Cannot book a past date or time";
    }
    return null;
};

// 1. Book an appointment
export const createAppointment = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const { date, timeSlot, reason } = req.body;

        const error = checkDateTime(date, timeSlot);
        if (error) {
            return res.status(400).json({ message: error });
        }

        const appointment = await Appointment.create({
            user: req.user?.id,
            date,
            timeSlot,
            reason
        });

        return res.status(201).json({ message: "Appointment booked", appointment });
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "This slot is already booked" });
        }
        return res.status(500).json({ message: "Internal server error" });
    }
};

// 2. Get my appointments
export const getMyAppointments = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const appointments = await Appointment.find({ user: req.user?.id }).sort({ date: 1, timeSlot: 1 });
        return res.status(200).json({ appointments });
    } catch (error) {
        return res.status(500).json({ message: "Internal server error" });
    }
};

// 3. Get one appointment by ID (only if it belongs to me)
export const getAppointmentById = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid appointment id" });
        }

        const appointment = await Appointment.findOne({ _id: id, user: req.user?.id });
        if (!appointment) {
            return res.status(404).json({ message: "Appointment not found" });
        }

        return res.status(200).json({ appointment });
    } catch (error) {
        return res.status(500).json({ message: "Internal server error" });
    }
};

// 4. Update an appointment (only if Pending or Confirmed)
export const updateAppointment = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid appointment id" });
        }

        const appointment = await Appointment.findOne({ _id: id, user: req.user?.id });
        if (!appointment) {
            return res.status(404).json({ message: "Appointment not found" });
        }

        if (appointment.status === "Cancelled" || appointment.status === "Completed") {
            return res.status(400).json({
                message: `Cannot update a ${appointment.status.toLowerCase()} appointment`
            });
        }

        const date = req.body.date ?? appointment.date;
        const timeSlot = req.body.timeSlot ?? appointment.timeSlot;

        const error = checkDateTime(date, timeSlot);
        if (error) {
            return res.status(400).json({ message: error });
        }

        appointment.date = date;
        appointment.timeSlot = timeSlot;
        if (req.body.reason !== undefined) {
            appointment.reason = req.body.reason;
        }

        await appointment.save();
        return res.status(200).json({ message: "Appointment updated", appointment });
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "This slot is already booked" });
        }
        return res.status(500).json({ message: "Internal server error" });
    }
};

// 5. Cancel an appointment
export const cancelAppointment = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid appointment id" });
        }

        const appointment = await Appointment.findOne({ _id: id, user: req.user?.id });
        if (!appointment) {
            return res.status(404).json({ message: "Appointment not found" });
        }

        if (appointment.status === "Cancelled") {
            return res.status(400).json({ message: "Appointment is already cancelled" });
        }
        if (appointment.status === "Completed") {
            return res.status(400).json({ message: "Cannot cancel a completed appointment" });
        }

        appointment.status = "Cancelled";
        await appointment.save();
        return res.status(200).json({ message: "Appointment cancelled", appointment });
    } catch (error) {
        return res.status(500).json({ message: "Internal server error" });
    }
};

// 6. Get available slots for a date: /available-slots?date=YYYY-MM-DD
export const getAvailableSlots = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const date = req.query.date;

        if (typeof date !== "string" || !DATE_REGEX.test(date) || isNaN(new Date(date).getTime())) {
            return res.status(400).json({ message: "date query is required as YYYY-MM-DD" });
        }

        const booked = await Appointment.find({
            date,
            status: { $in: ["Pending", "Confirmed"] }
        }).select("timeSlot");

        const bookedSlots = booked.map((a) => a.timeSlot);
        const now = new Date();

        const availableSlots = ALL_SLOTS.filter(
            (slot) => !bookedSlots.includes(slot) && new Date(`${date}T${slot}:00`) > now
        );

        return res.status(200).json({ date, availableSlots });
    } catch (error) {
        return res.status(500).json({ message: "Internal server error" });
    }
};