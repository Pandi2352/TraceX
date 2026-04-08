import dotenv from "dotenv";
dotenv.config();

function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing env variable: ${key}`);
  return value;
}

export const config = Object.freeze({
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT || "5000", 10),
  mongoUri: required("MONGO_URI"),
  jwt: {
    accessSecret: required("JWT_ACCESS_SECRET"),
    refreshSecret: required("JWT_REFRESH_SECRET"),
    limitedSecret: required("JWT_LIMITED_SECRET"),
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || "30d",
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || "30d",
    limitedExpiry: process.env.JWT_LIMITED_EXPIRY || "10m",
  },
  smtp: {
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT || "587", 10),
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || "noreply@tracex.dev",
  },
  clientUrl: process.env.CLIENT_URL || "http://localhost:5175",
});
