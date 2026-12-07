import { Router } from "express";
import { currentUser, login, signup } from "../controller/login";
import { authenticateUser } from "../middleware/middleware";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.get("/me", authenticateUser, currentUser);
export default router;