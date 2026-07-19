import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

const PAGE_SIZE = 8;

async function findOwnedCourse(teacherId: number, courseId: number) {
  return prisma.course.findFirst({ where: { id: courseId, teacherId } });
}

export async function listCourses(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10));

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where: { teacherId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { enrollments: true, questions: true } } },
    }),
    prisma.course.count({ where: { teacherId } }),
  ]);

  res.render("teacher/courses-index", {
    courses,
    page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  });
}

export function newCourseForm(req: Request, res: Response) {
  res.render("teacher/course-form", { mode: "create", course: null, formValues: {} });
}

export async function createCourse(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const { name, category, courseType, accessType } = req.body;

  if (!name || !category) {
    req.flash("error", "Course name and category are required.");
    return res.redirect("/teacher/courses/new");
  }

  const iconUrl = req.file ? `/uploads/${req.file.filename}` : null;

  const course = await prisma.course.create({
    data: {
      name,
      category,
      courseType: courseType === "ONBOARDING" || courseType === "JOB_READY" ? courseType : "CBT_MODULE",
      accessType: accessType === "PRIVATE" ? "PRIVATE" : "PUBLIC",
      iconUrl,
      teacherId,
    },
  });

  req.flash("success", `Course "${course.name}" was created.`);
  res.redirect(`/teacher/courses/${course.id}`);
}

export async function editCourseForm(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const course = await findOwnedCourse(teacherId, Number(req.params.id));
  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }
  res.render("teacher/course-form", { mode: "edit", course, formValues: course });
}

export async function updateCourse(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const courseId = Number(req.params.id);
  const course = await findOwnedCourse(teacherId, courseId);
  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }

  const { name, category, courseType, accessType } = req.body;
  const iconUrl = req.file ? `/uploads/${req.file.filename}` : course.iconUrl;

  await prisma.course.update({
    where: { id: courseId },
    data: {
      name: name || course.name,
      category: category || course.category,
      courseType: courseType === "ONBOARDING" || courseType === "JOB_READY" ? courseType : "CBT_MODULE",
      accessType: accessType === "PRIVATE" ? "PRIVATE" : "PUBLIC",
      iconUrl,
    },
  });

  req.flash("success", "Course updated.");
  res.redirect(`/teacher/courses/${courseId}`);
}

export async function deleteCourse(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const courseId = Number(req.params.id);
  const course = await findOwnedCourse(teacherId, courseId);
  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }

  await prisma.course.delete({ where: { id: courseId } });
  req.flash("success", `Course "${course.name}" was deleted.`);
  res.redirect("/teacher/courses");
}

export async function courseDetails(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const courseId = Number(req.params.id);

  const course = await prisma.course.findFirst({
    where: { id: courseId, teacherId },
    include: {
      questions: { orderBy: { order: "asc" }, include: { options: true } },
      _count: { select: { enrollments: true } },
    },
  });

  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }

  res.render("teacher/course-details", { course });
}

export async function courseStudents(req: Request, res: Response) {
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
    orderBy: { enrolledAt: "desc" },
  });

  const attempts = await prisma.testAttempt.findMany({ where: { courseId } });
  const attemptByStudent = new Map(attempts.map((a) => [a.studentId, a]));

  const students = enrollments.map((e) => ({
    ...e.student,
    enrolledAt: e.enrolledAt,
    attempt: attemptByStudent.get(e.studentId) || null,
  }));

  res.render("teacher/course-students", { course, students });
}

export function addStudentForm(req: Request, res: Response) {
  res.render("teacher/add-student", { course: { id: req.params.id }, formValues: { email: "" } });
}

export async function addStudent(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const courseId = Number(req.params.id);
  const course = await findOwnedCourse(teacherId, courseId);
  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }

  const { email } = req.body;
  const student = email ? await prisma.user.findFirst({ where: { email, role: "STUDENT" } }) : null;

  if (!student) {
    req.flash("error", `No student account found for "${email}". Ask them to sign up first.`);
    return res.redirect(`/teacher/courses/${courseId}/students/add`);
  }

  const existing = await prisma.enrollment.findUnique({
    where: { courseId_studentId: { courseId, studentId: student.id } },
  });
  if (existing) {
    req.flash("error", `${student.name} is already enrolled in this course.`);
    return res.redirect(`/teacher/courses/${courseId}/students/add`);
  }

  await prisma.enrollment.create({ data: { courseId, studentId: student.id } });
  req.flash("success", `${student.name} was added to the course.`);
  res.redirect(`/teacher/courses/${courseId}/students`);
}

export async function removeStudent(req: Request, res: Response) {
  const teacherId = req.session.userId!;
  const courseId = Number(req.params.id);
  const studentId = Number(req.params.studentId);
  const course = await findOwnedCourse(teacherId, courseId);
  if (!course) {
    req.flash("error", "Course not found.");
    return res.redirect("/teacher/courses");
  }

  await prisma.enrollment.deleteMany({ where: { courseId, studentId } });
  req.flash("success", "Student removed from the course.");
  res.redirect(`/teacher/courses/${courseId}/students`);
}
