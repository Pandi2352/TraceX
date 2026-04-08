import { CorsOptions } from "cors";
import { config } from "./index";

export const corsOptions: CorsOptions = {
  origin: [config.clientUrl],
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};
