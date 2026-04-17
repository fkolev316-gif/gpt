import OpenAI from "openai";

const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
  throw new Error("OPENAI_API_KEY is missing. Add it in your environment variables.");
}

export const openai = new OpenAI({ apiKey });
export const DEFAULT_MODEL = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";
