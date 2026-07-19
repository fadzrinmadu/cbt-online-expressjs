import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

async function findOwnedCourse(teacherId: number, courseId: number) {
  return prisma.course.findFirst({ where: { id: courseId, teacherId } });
}

export async function rapportList(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const courseId = Number(req.params.id);
  const course = await findOwnedCourse(teacherId, courseId);
  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }

  const enrollments = await prisma.enrollment.findMany({
    where: { courseId },
    include: { student: true },
    orderBy: { enrolledAt: "asc" },
  });
  const attempts = await prisma.testAttempt.findMany({ where: { courseId } });
  const attemptByStudent = new Map(attempts.map((a) => [a.studentId, a]));

  const rows = enrollments.map((e) => ({
    student: e.student,
    attempt: attemptByStudent.get(e.studentId) || null,
  }));

  res.render("teacher/rapport-list", { course, rows });
}

export async function rapportDetails(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const courseId = Number(req.params.id);
  const studentId = Number(req.params.studentId);
  const course = await findOwnedCourse(teacherId, courseId);
  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }

  const student = await prisma.user.findUnique({ where: { id: studentId } });
  const attempt = await prisma.testAttempt.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
    include: {
      answers: {
        include: { question: true, selectedOption: true },
        orderBy: { question: { order: "asc" } },
      },
    },
  });

  if (!student || !attempt) {
    req.flash("error", "This student has not completed the test yet.");
    return res.redirect(`/teacher/courses/${courseId}/rapport`);
  }

  const correctCount = attempt.answers.filter((a) => a.isCorrect).length;

  res.render("teacher/rapport-details", {
    course,
    student,
    attempt,
    correctCount,
    total: attempt.answers.length,
  });
}
