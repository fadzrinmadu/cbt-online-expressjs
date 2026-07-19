import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

async function findOwnedCourse(teacherId: number, courseId: number) {
  return prisma.course.findFirst({ where: { id: courseId, teacherId } });
}

function extractAnswers(body: Record<string, unknown>) {
  const texts = [body["answer-1"], body["answer-2"], body["answer-3"], body["answer-4"]] as string[];
  const correctIndex = parseInt(String(body["correct"]), 10);
  return texts
    .map((text, index) => ({ text: (text || "").trim(), isCorrect: index === correctIndex }))
    .filter((option) => option.text.length > 0);
}

export async function newQuestionForm(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const course = await findOwnedCourse(teacherId, Number(req.params.id));
  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }
  res.render("teacher/question-form", { mode: "create", course, question: null });
}

export async function createQuestion(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const courseId = Number(req.params.id);
  const course = await findOwnedCourse(teacherId, courseId);
  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }

  const question = String(req.body.question || "").trim();
  const options = extractAnswers(req.body);

  if (!question || options.length < 2 || !options.some((o) => o.isCorrect)) {
    req.flash("error", "Please provide a question, at least 2 answers, and mark one as correct.");
    return res.redirect(`/teacher/courses/${courseId}/questions/new`);
  }

  const count = await prisma.question.count({ where: { courseId } });

  await prisma.question.create({
    data: {
      courseId,
      text: question,
      order: count + 1,
      options: { create: options },
    },
  });

  req.flash("success", "Question added.");
  res.redirect(`/teacher/courses/${courseId}`);
}

export async function editQuestionForm(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const courseId = Number(req.params.id);
  const course = await findOwnedCourse(teacherId, courseId);
  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }

  const question = await prisma.question.findFirst({
    where: { id: Number(req.params.questionId), courseId },
    include: { options: true },
  });
  if (!question) {
    req.flash("error", "Question not found.");
    return res.redirect(`/teacher/courses/${courseId}`);
  }

  res.render("teacher/question-form", { mode: "edit", course, question });
}

export async function updateQuestion(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const courseId = Number(req.params.id);
  const questionId = Number(req.params.questionId);
  const course = await findOwnedCourse(teacherId, courseId);
  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }

  const existingQuestion = await prisma.question.findFirst({ where: { id: questionId, courseId } });
  if (!existingQuestion) {
    req.flash("error", "Question not found.");
    return res.redirect(`/teacher/courses/${courseId}`);
  }

  const question = String(req.body.question || "").trim();
  const options = extractAnswers(req.body);

  if (!question || options.length < 2 || !options.some((o) => o.isCorrect)) {
    req.flash("error", "Please provide a question, at least 2 answers, and mark one as correct.");
    return res.redirect(`/teacher/courses/${courseId}/questions/${questionId}/edit`);
  }

  await prisma.$transaction([
    prisma.question.update({ where: { id: questionId }, data: { text: question } }),
    prisma.answerOption.deleteMany({ where: { questionId } }),
    prisma.answerOption.createMany({
      data: options.map((o) => ({ ...o, questionId })),
    }),
  ]);

  req.flash("success", "Question updated.");
  res.redirect(`/teacher/courses/${courseId}`);
}

export async function deleteQuestion(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const courseId = Number(req.params.id);
  const questionId = Number(req.params.questionId);
  const course = await findOwnedCourse(teacherId, courseId);
  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }

  await prisma.question.deleteMany({ where: { id: questionId, courseId } });
  req.flash("success", "Question deleted.");
  res.redirect(`/teacher/courses/${courseId}`);
}
