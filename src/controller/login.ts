import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import User from "../model/user.model";
import bcrypt from "bcrypt";
import { AuthenticatedRequest } from "../middleware/middleware";

const createToken = (id: string, email: string) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign({ id, email }, secret, { expiresIn: "7d" });
};

export const signup = async (req: Request, res: Response) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            password.length < 8
        ) {
            return res.status(400).json({
                message: "Name, email, and a password of at least 8 characters are required"
            });
        }

        // Check existing user
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                message: "User already exists"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = await User.create({
            name,
            email,
            password: hashedPassword
        });

        return res.status(201).json({
            message: "Signup successful",
            token: createToken(user.id, user.email),
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error: any) {
        return res.status(500).json({
            message: "Internal server error", error: error.message
        });
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== "string" || typeof password !== "string") {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // Find user
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        return res.status(200).json({
            message: "Login successful",
            token: createToken(user.id, user.email),
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const currentUser = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const user = await User.findById(req.user?.id).select("name email");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });
    } catch (error) {
        return res.status(500).json({ message: "Internal server error" });
    }
};