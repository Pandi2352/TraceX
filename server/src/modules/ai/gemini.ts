import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from "../../config";
import { logger } from "../../config/logger";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

let model: any = null;

function getModel() {
  if (!model && GEMINI_API_KEY) {
    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  }
  return model;
}

export async function askGemini(systemPrompt: string, userMessage: string): Promise<string> {
  const m = getModel();
  if (!m) {
    return "AI service not configured. Please set GEMINI_API_KEY in server .env file.";
  }

  try {
    const result = await m.generateContent({
      contents: [
        { role: "user", parts: [{ text: `${systemPrompt}\n\nUser question: ${userMessage}` }] },
      ],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 2000,
      },
    });

    const response = result.response;
    return response.text() || "No response from AI.";
  } catch (error: any) {
    logger.error("Gemini AI error:", error.message);
    return `AI error: ${error.message}`;
  }
}
