import { NextFunction, Request, Response } from "express";

export function requireGuest(req: Request, res: Response, next: NextFunction) {
  if (req.session.userId) {
    return res.redirect("/");
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    req.flash("error", "Please sign in to continue.");
    return res.redirect("/signin");
  }
  next();
}

export function requireRole(role: "TEACHER" | "STUDENT") {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.session.role !== role) {
      req.flash("error", "You do not have access to that page.");
      return res.redirect("/");
    }
    next();
  };
}
