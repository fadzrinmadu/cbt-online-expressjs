import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";

export function showSignIn(req: Request, res: Response) {
  res.render("auth/signin", { formValues: { email: "" } });
}

export function showSignUp(req: Request, res: Response) {
  res.render("auth/signup", { formValues: { name: "", email: "", role: "STUDENT" } });
}

export async function signUp(req: Request, res: Response) {
  const { name, email, password, "confirm-password": confirmPassword, role } = req.body;
  const formValues = { name, email, role: role === "TEACHER" ? "TEACHER" : "STUDENT" };

  if (!name || !email || !password) {
    req.flash("error", "Please fill in all fields.");
    return res.render("auth/signup", { formValues });
  }

  if (password !== confirmPassword) {
    req.flash("error", "Password and confirm password do not match.");
    return res.render("auth/signup", { formValues });
  }

  if (String(password).length < 6) {
    req.flash("error", "Password must be at least 6 characters.");
    return res.render("auth/signup", { formValues });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    req.flash("error", "An account with that email already exists.");
    return res.render("auth/signup", { formValues });
  }

  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashed,
      role: role === "TEACHER" ? "TEACHER" : "STUDENT",
    },
  });

  req.session.userId = user.id;
  req.session.role = user.role;
  req.session.name = user.name;

  req.flash("success", `Welcome, ${user.name}! Your account has been created.`);
  res.redirect("/");
}

export async function signIn(req: Request, res: Response) {
  const { email, password } = req.body;

  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  const valid = user ? await bcrypt.compare(password || "", user.password) : false;

  if (!user || !valid) {
    req.flash("error", "Invalid email or password.");
    return res.render("auth/signin", { formValues: { email } });
  }

  req.session.userId = user.id;
  req.session.role = user.role;
  req.session.name = user.name;

  res.redirect("/");
}

export function signOut(req: Request, res: Response) {
  req.session.destroy(() => {
    res.redirect("/signin");
  });
}
