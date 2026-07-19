import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import { uploadCourseIcon } from "../middleware/upload";
import * as courseController from "../controllers/teacherCourse.controller";
import * as questionController from "../controllers/teacherQuestion.controller";
import * as rapportController from "../controllers/teacherRapport.controller";

const router = Router();

router.use(requireAuth, requireRole("TEACHER"));

router.get("/courses", asyncHandler(courseController.listCourses));
router.get("/courses/new", courseController.newCourseForm);
router.post("/courses", uploadCourseIcon.single("icon"), asyncHandler(courseController.createCourse));

router.get("/courses/:id", asyncHandler(courseController.courseDetails));
router.get("/courses/:id/edit", asyncHandler(courseController.editCourseForm));
router.put("/courses/:id", uploadCourseIcon.single("icon"), asyncHandler(courseController.updateCourse));
router.delete("/courses/:id", asyncHandler(courseController.deleteCourse));

router.get("/courses/:id/students", asyncHandler(courseController.courseStudents));
router.get("/courses/:id/students/add", courseController.addStudentForm);
router.post("/courses/:id/students", asyncHandler(courseController.addStudent));
router.delete("/courses/:id/students/:studentId", asyncHandler(courseController.removeStudent));

router.get("/courses/:id/questions/new", asyncHandler(questionController.newQuestionForm));
router.post("/courses/:id/questions", asyncHandler(questionController.createQuestion));
router.get("/courses/:id/questions/:questionId/edit", asyncHandler(questionController.editQuestionForm));
router.put("/courses/:id/questions/:questionId", asyncHandler(questionController.updateQuestion));
router.delete("/courses/:id/questions/:questionId", asyncHandler(questionController.deleteQuestion));

router.get("/courses/:id/rapport", asyncHandler(rapportController.rapportList));
router.get("/courses/:id/rapport/:studentId", asyncHandler(rapportController.rapportDetails));

export default router;
