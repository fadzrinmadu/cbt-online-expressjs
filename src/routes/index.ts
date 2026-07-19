import { Router } from "express";

const router = Router();

router.get("/", (req, res) => {
  if (!req.session.userId) {
    return res.redirect("/signin");
  }
  if (req.session.role === "TEACHER") {
    return res.redirect("/teacher/courses");
  }
  return res.redirect("/student/courses");
});

export default router;
