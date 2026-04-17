import { NextResponse } from "next/server";
import { DEFAULT_MODEL, openai } from "@/lib/openai";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export async function POST(req: Request) {
  try {
    const { messages } = (await req.json()) as { messages?: Message[] };

    if (!messages?.length) {
      return NextResponse.json({ error: "Missing messages." }, { status: 400 });
    }

    const completion = await openai.responses.create({
      model: DEFAULT_MODEL,
      input: [
        {
          role: "system",
          content:
            "You are a helpful Bulgarian AI teacher. Be concise, clear, and explain concepts in practical steps."
        },
        ...messages.map((m) => ({ role: m.role, content: m.content }))
      ]
    });

    const answer = completion.output_text?.trim() || "Нямам отговор в момента.";

    return NextResponse.json({ answer });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to process chat request." }, { status: 500 });
  }
}
