import { NextResponse } from "next/server";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { DEFAULT_MODEL, openai } from "@/lib/openai";

const quizSchema = z.object({
  topic: z.string(),
  secondsPerQuestion: z.number().min(5).max(90),
  questions: z
    .array(
      z.object({
        question: z.string(),
        options: z.array(z.string()).length(4),
        correctAnswerIndex: z.number().int().min(0).max(3),
        explanation: z.string()
      })
    )
    .min(3)
    .max(15)
});

export async function POST(req: Request) {
  try {
    const {
      topic,
      numberOfQuestions = 6,
      secondsPerQuestion = 20
    } = (await req.json()) as {
      topic?: string;
      numberOfQuestions?: number;
      secondsPerQuestion?: number;
    };

    if (!topic?.trim()) {
      return NextResponse.json({ error: "Topic is required." }, { status: 400 });
    }

    const prompt = `Create a multiple-choice quiz in Bulgarian about: "${topic}".
- Total questions: ${Math.min(Math.max(numberOfQuestions, 3), 15)}
- 4 options per question
- Exactly one correct option
- Include short explanation why the answer is correct
- Difficulty: mixed (easy to medium)
- Keep wording suitable for students.
- Timer per question: ${Math.min(Math.max(secondsPerQuestion, 5), 90)} seconds`;

    const response = await openai.responses.parse({
      model: DEFAULT_MODEL,
      input: [
        {
          role: "system",
          content:
            "You generate strict JSON only. No markdown. Return valid quiz data in Bulgarian."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      text: {
        format: zodTextFormat(quizSchema, "quiz")
      }
    });

    return NextResponse.json(response.output_parsed);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to generate quiz." }, { status: 500 });
  }
}
