import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import * as courseController from "../controllers/studentCourse.controller";
import * as learningController from "../controllers/studentLearning.controller";

const router = Router();

router.use(requireAuth, requireRole("STUDENT"));

router.get("/courses", asyncHandler(courseController.myCourses));
router.get("/browse", asyncHandler(courseController.browseCourses));
router.post("/browse/:id/enroll", asyncHandler(courseController.enrollInCourse));

router.get("/courses/:id/learn", asyncHandler(learningController.startOrContinueTest));
router.get("/courses/:id/learn/:questionId", asyncHandler(learningController.showQuestion));
router.post("/courses/:id/learn/:questionId", asyncHandler(learningController.submitAnswer));

router.get("/courses/:id/finished", asyncHandler(learningController.showFinished));
router.get("/courses/:id/rapport", asyncHandler(learningController.myRapport));

export default router;
