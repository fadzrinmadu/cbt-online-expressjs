import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

async function getEnrolledCourse(studentId: number, courseId: number) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
    include: { course: true },
  });
  return enrollment?.course || null;
}

async function finishAttemptIfComplete(attemptId: number) {
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: { answers: true, course: { include: { _count: { select: { questions: true } } } } },
  });
  if (!attempt || attempt.finishedAt) return attempt;

  const totalQuestions = attempt.course._count.questions;
  if (attempt.answers.length < totalQuestions) return attempt;

  const correct = attempt.answers.filter((a) => a.isCorrect).length;
  const score = totalQuestions > 0 ? Math.round((correct / totalQuestions) * 100) : 0;

  return prisma.testAttempt.update({
    where: { id: attemptId },
    data: { finishedAt: new Date(), score },
  });
}

export async function startOrContinueTest(req: Request, res: Response) {
  const studentId = req.session.userId!;
  const courseId = Number(req.params.id);

  const course = await getEnrolledCourse(studentId, courseId);
  if (!course) {
    req.flash("error", "You are not enrolled in this course.");
    return res.redirect("/student/courses");
  }

  const questionCount = await prisma.question.count({ where: { courseId } });
  if (questionCount === 0) {
    req.flash("error", "This course does not have any test questions yet.");
    return res.redirect("/student/courses");
  }

  let attempt = await prisma.testAttempt.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
    include: { answers: true },
  });

  if (attempt?.finishedAt) {
    return res.redirect(`/student/courses/${courseId}/rapport`);
  }

  if (!attempt) {
    attempt = await prisma.testAttempt.create({
      data: { courseId, studentId },
      include: { answers: true },
    });
  }

  const answeredQuestionIds = new Set(attempt.answers.map((a) => a.questionId));
  const nextQuestion = await prisma.question.findFirst({
    where: { courseId, id: { notIn: Array.from(answeredQuestionIds) } },
    orderBy: { order: "asc" },
  });

  if (!nextQuestion) {
    await finishAttemptIfComplete(attempt.id);
    return res.redirect(`/student/courses/${courseId}/finished`);
  }

  res.redirect(`/student/courses/${courseId}/learn/${nextQuestion.id}`);
}

export async function showQuestion(req: Request, res: Response) {
  const studentId = req.session.userId!;
  const courseId = Number(req.params.id);
  const questionId = Number(req.params.questionId);

  const course = await getEnrolledCourse(studentId, courseId);
  if (!course) {
    req.flash("error", "You are not enrolled in this course.");
    return res.redirect("/student/courses");
  }

  const attempt = await prisma.testAttempt.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
  });
  if (!attempt || attempt.finishedAt) {
    return res.redirect(`/student/courses/${courseId}/learn`);
  }

  const question = await prisma.question.findFirst({
    where: { id: questionId, courseId },
    include: { options: true },
  });
  if (!question) {
    req.flash("error", "Question not found.");
    return res.redirect(`/student/courses/${courseId}/learn`);
  }

  const [answeredCount, totalCount] = await Promise.all([
    prisma.studentAnswer.count({ where: { attemptId: attempt.id } }),
    prisma.question.count({ where: { courseId } }),
  ]);

  res.render("student/learning", {
    course,
    question,
    progress: { current: answeredCount + 1, total: totalCount },
  });
}

export async function submitAnswer(req: Request, res: Response) {
  const studentId = req.session.userId!;
  const courseId = Number(req.params.id);
  const questionId = Number(req.params.questionId);

  const course = await getEnrolledCourse(studentId, courseId);
  if (!course) {
    req.flash("error", "You are not enrolled in this course.");
    return res.redirect("/student/courses");
  }

  const attempt = await prisma.testAttempt.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
  });
  if (!attempt || attempt.finishedAt) {
    return res.redirect(`/student/courses/${courseId}/learn`);
  }

  const question = await prisma.question.findFirst({
    where: { id: questionId, courseId },
    include: { options: true },
  });
  if (!question) {
    req.flash("error", "Question not found.");
    return res.redirect(`/student/courses/${courseId}/learn`);
  }

  const selectedOptionId = req.body.answer ? Number(req.body.answer) : null;
  const selectedOption = question.options.find((o) => o.id === selectedOptionId);

  if (!selectedOption) {
    req.flash("error", "Please choose an answer before continuing.");
    return res.redirect(`/student/courses/${courseId}/learn/${questionId}`);
  }

  await prisma.studentAnswer.upsert({
    where: { attemptId_questionId: { attemptId: attempt.id, questionId } },
    update: { selectedOptionId, isCorrect: selectedOption.isCorrect },
    create: {
      attemptId: attempt.id,
      questionId,
      selectedOptionId,
      isCorrect: selectedOption.isCorrect,
    },
  });

  res.redirect(`/student/courses/${courseId}/learn`);
}

export async function showFinished(req: Request, res: Response) {
  const studentId = req.session.userId!;
  const courseId = Number(req.params.id);

  const course = await getEnrolledCourse(studentId, courseId);
  if (!course) {
    req.flash("error", "You are not enrolled in this course.");
    return res.redirect("/student/courses");
  }

  const attempt = await prisma.testAttempt.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
  });
  if (!attempt) {
    return res.redirect(`/student/courses/${courseId}/learn`);
  }

  const finished = await finishAttemptIfComplete(attempt.id);
  if (!finished?.finishedAt) {
    return res.redirect(`/student/courses/${courseId}/learn`);
  }

  res.render("student/learning-finished", { course, attempt: finished });
}

export async function myRapport(req: Request, res: Response) {
  const studentId = req.session.userId!;
  const courseId = Number(req.params.id);

  const course = await getEnrolledCourse(studentId, courseId);
  if (!course) {
    req.flash("error", "You are not enrolled in this course.");
    return res.redirect("/student/courses");
  }

  const attempt = await prisma.testAttempt.findUnique({
    where: { courseId_studentId: { courseId, studentId } },
    include: {
      answers: {
        include: { question: true, selectedOption: true },
        orderBy: { question: { order: "asc" } },
      },
    },
  });

  if (!attempt || !attempt.finishedAt) {
    req.flash("error", "You haven't finished this test yet.");
    return res.redirect(`/student/courses/${courseId}/learn`);
  }

  const correctCount = attempt.answers.filter((a) => a.isCorrect).length;
  const passed = (attempt.score || 0) >= 60;

  res.render("student/rapport-details", {
    course,
    attempt,
    correctCount,
    total: attempt.answers.length,
    passed,
  });
}
