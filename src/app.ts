import path from "path";
import express, { NextFunction, Request, Response } from "express";
import session from "express-session";
import flash from "connect-flash";
import methodOverride from "method-override";

import { env } from "./config/env";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler";
import authRoutes from "./routes/auth.routes";
import teacherRoutes from "./routes/teacher.routes";
import studentRoutes from "./routes/student.routes";
import indexRoutes from "./routes/index";

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "..", "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "..", "public")));

app.use(
  session({
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 8, // 8 hours
    },
  })
);
app.use(flash());

app.use((req: Request, res: Response, next: NextFunction) => {
  res.locals.currentUser = req.session.userId
    ? { id: req.session.userId, role: req.session.role, name: req.session.name }
    : null;
  res.locals.successMessages = req.flash("success");
  res.locals.errorMessages = req.flash("error");
  next();
});

app.use("/", indexRoutes);
app.use("/", authRoutes);
app.use("/teacher", teacherRoutes);
app.use("/student", studentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
