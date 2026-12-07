import mongoose, { Schema, Document } from "mongoose";

export interface IAppointment extends Document {
    user: mongoose.Types.ObjectId;
    date: string;
    timeSlot: string;
    reason?: string;
    status: "Pending" | "Confirmed" | "Cancelled" | "Completed";
}

const appointmentSchema = new Schema<IAppointment>(
    {
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        date: { type: String, required: true },
        timeSlot: { type: String, required: true },
        reason: { type: String, trim: true },
        status: {
            type: String,
            enum: ["Pending", "Confirmed", "Cancelled", "Completed"],
            default: "Pending"
        }
    },
    { timestamps: true }
);

appointmentSchema.index(
    { date: 1, timeSlot: 1 },
    {
        unique: true,
        partialFilterExpression: { status: { $in: ["Pending", "Confirmed"] } }
    }
);

export default mongoose.model<IAppointment>("Appointment", appointmentSchema);