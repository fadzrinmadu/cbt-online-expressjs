import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash("password123", 10);

  const teacher = await prisma.user.upsert({
    where: { email: "teacher@example.com" },
    update: {},
    create: {
      name: "Fany Alqo",
      email: "teacher@example.com",
      password,
      role: "TEACHER",
    },
  });

  const student = await prisma.user.upsert({
    where: { email: "student@example.com" },
    update: {},
    create: {
      name: "Bondan Poro",
      email: "student@example.com",
      password,
      role: "STUDENT",
    },
  });

  const course = await prisma.course.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: "Digital Marketing 101",
      category: "Marketing",
      courseType: "CBT_MODULE",
      accessType: "PUBLIC",
      isPublished: true,
      teacherId: teacher.id,
    },
  });

  await prisma.enrollment.upsert({
    where: { courseId_studentId: { courseId: course.id, studentId: student.id } },
    update: {},
    create: { courseId: course.id, studentId: student.id },
  });

  const existingQuestions = await prisma.question.count({ where: { courseId: course.id } });
  if (existingQuestions === 0) {
    await prisma.question.create({
      data: {
        courseId: course.id,
        text: "Why do we need to do marketing?",
        order: 1,
        options: {
          create: [
            { text: "To reach and grow an audience", isCorrect: true },
            { text: "To avoid selling products", isCorrect: false },
            { text: "It is legally required", isCorrect: false },
            { text: "It has no real purpose", isCorrect: false },
          ],
        },
      },
    });

    await prisma.question.create({
      data: {
        courseId: course.id,
        text: "Do we need to pay influencers, and when?",
        order: 2,
        options: {
          create: [
            { text: "Never, it's always free", isCorrect: false },
            { text: "Yes, based on agreed partnership terms", isCorrect: true },
            { text: "Only on weekends", isCorrect: false },
            { text: "Only if they ask twice", isCorrect: false },
          ],
        },
      },
    });
  }

  console.log("Seed complete:");
  console.log(`  Teacher login: teacher@example.com / password123`);
  console.log(`  Student login: student@example.com / password123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
