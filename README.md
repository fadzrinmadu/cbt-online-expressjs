# CBT Online — Express.js Edition

A full, working Computer Based Test (CBT) exam app: Express.js + TypeScript on the server, Prisma + MySQL for data, EJS + TailwindCSS for the UI (reusing the visual design from `../src`).

## Features

- **Two roles**: Teacher/Manager and Student, with role-based access control on every route.
- **Course & test management**: teachers create courses and add multiple-choice questions to them.
- **Student enrollment**: teachers add students to a course by email, and/or students self-enroll into public courses.
- **Sign up / sign in**: session-based auth with hashed passwords (bcrypt).
- **Taking a test**: one question at a time, progress tracked, auto-scored on submit.
- **Rapport (results)**: students see their own per-question results and pass/fail; teachers see results for every student in a course.

## Tech stack

- Express.js 4 + TypeScript
- Prisma ORM + MySQL
- EJS server-rendered views
- TailwindCSS (compiled to `public/css/output.css`)
- express-session + connect-flash for auth/flash messages
- multer for course icon uploads

## Prerequisites

- Node.js 18+
- A running MySQL server (8.x or 5.7) and a database you can connect to

## Setup

```bash
cd cbt-online-expressjs
npm install
cp .env.example .env
```

Edit `.env` and set `DATABASE_URL` to your MySQL connection string, e.g.:

```
DATABASE_URL="mysql://root:yourpassword@localhost:3306/cbt_online"
```

Create the database schema:

```bash
npx prisma migrate dev --name init
```

Seed demo data (a teacher, a student, one course with two questions):

```bash
npm run seed
```

Demo accounts after seeding:

- Teacher: `teacher@example.com` / `password123`
- Student: `student@example.com` / `password123`

## Running in development

This runs the TypeScript server (with reload) and the Tailwind CSS watcher together:

```bash
npm run dev
```

Visit http://localhost:3000

## Building for production

```bash
npm run build
npm start
```

## Project structure

```
prisma/schema.prisma   Data model (User, Course, Enrollment, Question, AnswerOption, TestAttempt, StudentAnswer)
prisma/seed.ts          Demo data seeder
src/                    Express + TypeScript source
  app.ts                 Express app wiring (sessions, flash, routes)
  server.ts               Entry point
  controllers/            Route handlers
  routes/                  Route definitions (auth, teacher, student)
  middleware/              Auth guards, upload handling, error handling
views/                  EJS templates (auth, teacher, student, shared partials)
public/                 Static assets + compiled Tailwind CSS + uploaded course icons
src-tailwind/input.css  Tailwind entry point (compiled to public/css/output.css)
```

## Notes

- Sessions use the default in-memory store, which is fine for local development/demo but resets on server restart and won't scale across multiple processes — swap in a store like `connect-redis` before deploying for real use.
- Course icon uploads are stored on local disk under `public/uploads`.
- A course must be `PUBLIC` for students to self-enroll via "Browse Courses"; `PRIVATE` courses only accept students a teacher adds directly.
