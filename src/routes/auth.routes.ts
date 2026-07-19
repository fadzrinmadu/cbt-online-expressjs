import { Router } from "express";
import { requireGuest } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import * as authController from "../controllers/auth.controller";

const router = Router();

router.get("/signin", requireGuest, authController.showSignIn);
router.post("/signin", requireGuest, asyncHandler(authController.signIn));

router.get("/signup", requireGuest, authController.showSignUp);
router.post("/signup", requireGuest, asyncHandler(authController.signUp));

router.post("/logout", authController.signOut);

export default router;
