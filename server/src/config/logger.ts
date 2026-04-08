import winston from "winston";
import { config } from "./index";

const { combine, timestamp, printf, colorize, json } = winston.format;

const devFormat = combine(
  colorize(),
  timestamp({ format: "HH:mm:ss" }),
  printf(({ timestamp, level, message, ...meta }) => {
    const metaStr = Object.keys(meta).length ? JSON.stringify(meta) : "";
    return `${timestamp} ${level}: ${message} ${metaStr}`;
  })
);

const prodFormat = combine(timestamp(), json());

export const logger = winston.createLogger({
  level: config.nodeEnv === "development" ? "debug" : "info",
  format: config.nodeEnv === "development" ? devFormat : prodFormat,
  transports: [
    new winston.transports.Console(),
    ...(config.nodeEnv === "production"
      ? [new winston.transports.File({ filename: "logs/error.log", level: "error" })]
      : []),
  ],
});
