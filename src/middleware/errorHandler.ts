import { NextFunction, Request, Response } from "express";

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).render("errors/404", { url: req.originalUrl });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
  console.error(err);
  const status = (err as { status?: number }).status || 500;
  res.status(status).render("errors/500", {
    message: err.message || "Something went wrong",
  });
}
