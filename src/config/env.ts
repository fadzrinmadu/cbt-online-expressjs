import dotenv from "dotenv";

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  port: parseInt(process.env.PORT || "3000", 10),
  sessionSecret: process.env.SESSION_SECRET || "dev-secret-change-me",
  databaseUrl: required("DATABASE_URL"),
  isProduction: process.env.NODE_ENV === "production",
};
