import express from "express";
import mongoose from "mongoose";
import router from "./src/routes/route";
import appointmentRouter from "./src/routes/appointment.routes";
const app = express();

const PORT = Number(process.env.PORT ?? 8000);
const MONGOURI = process.env.MONGODB_URI;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN;

if (!MONGOURI) {
    throw new Error("MONGODB_URI is not configured");
}

if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
}

app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && origin === FRONTEND_ORIGIN) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, OPTIONS");
    }

    if (req.method === "OPTIONS") {
        return res.sendStatus(origin === FRONTEND_ORIGIN ? 204 : 403);
    }

    next();
});
app.use(express.json());

await mongoose.connect(MONGOURI);
console.log("MongoDB connected successfully");

app.use("/api", router);
app.use("/api/auth", router);
app.use("/api/appointments", appointmentRouter);

app.listen(PORT, () => {
    console.log(`API server listening on port ${PORT}`);
});