import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

export async function myCourses(req: Request, res: Response) {
  const studentId = req.session.userId!;

  const enrollments = await prisma.enrollment.findMany({
    where: { studentId },
    include: {
      course: { include: { _count: { select: { questions: true } } } },
    },
    orderBy: { enrolledAt: "desc" },
  });

  const attempts = await prisma.testAttempt.findMany({ where: { studentId } });
  const attemptByCourse = new Map(attempts.map((a) => [a.courseId, a]));

  const courses = enrollments.map((e) => ({
    ...e.course,
    attempt: attemptByCourse.get(e.courseId) || null,
  }));

  res.render("student/my-course", { courses });
}

export async function browseCourses(req: Request, res: Response) {
  const studentId = req.session.userId!;

  const [allCourses, enrollments] = await Promise.all([
    prisma.course.findMany({
      where: { isPublished: true, accessType: "PUBLIC" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.enrollment.findMany({ where: { studentId } }),
  ]);

  const enrolledIds = new Set(enrollments.map((e) => e.courseId));
  const courses = allCourses.filter((c) => !enrolledIds.has(c.id));

  res.render("student/browse-courses", { courses });
}

export async function enrollInCourse(req: Request, res: Response) {
  const studentId = req.session.userId!;
  const courseId = Number(req.params.id);

  const course = await prisma.course.findFirst({
    where: { id: courseId, isPublished: true, accessType: "PUBLIC" },
  });
  if (!course) {
    req.flash("error", "This course is not available for self sign-up.");
    return res.redirect("/student/browse");
  }

  const existing = await prisma.enrollment.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
  });
  if (!existing) {
    await prisma.enrollment.create({ data: { courseId, studentId } });
    req.flash("success", `You have joined "${course.name}".`);
  }

  res.redirect("/student/courses");
}
