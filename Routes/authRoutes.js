import express from "express";
import {
  register,
  loginUser,
  logoutUser,
  getMe,
} from "../Controllers/authController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { authLimiter } from "../middleware/rateLimiters.js";

const router = express.Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, loginUser);
router.get("/me", authMiddleware, getMe);
router.post("/logout", logoutUser);

export default router;
