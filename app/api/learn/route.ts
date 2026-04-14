import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";

export const runtime = "nodejs";

const LEVELS = ["beginner", "intermediate", "advanced"] as const;
const LESSON_MODES = ["explain", "reteach", "deeper"] as const;
const LEARNER_TYPES = [
  "visual",
  "auditory",
  "reading",
  "kinesthetic",
  "balanced",
] as const;

type Level = (typeof LEVELS)[number];
type LessonMode = (typeof LESSON_MODES)[number];
type LearnerType = (typeof LEARNER_TYPES)[number];

interface LearnAttachment {
  name?: string;
  content?: string;
  truncated?: boolean;
}

interface LearnRequestBody {
  topic?: string;
  level?: Level;
  mode?: LessonMode;
  learnerType?: LearnerType;
  attachment?: LearnAttachment;
}

interface ProviderErrorDetails {
  status: number;
  message: string;
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isOneOf<T extends readonly string[]>(
  value: unknown,
  options: T,
): value is T[number] {
  return isString(value) && options.includes(value as T[number]);
}

function isLearnAttachment(value: unknown): value is LearnAttachment {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const attachment = value as Record<string, unknown>;

  return (
    (attachment.name === undefined || isString(attachment.name)) &&
    (attachment.content === undefined || isString(attachment.content)) &&
    (attachment.truncated === undefined || typeof attachment.truncated === "boolean")
  );
}

function isLearnRequestBody(value: unknown): value is LearnRequestBody {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const body = value as Record<string, unknown>;

  return (
    (body.topic === undefined || isString(body.topic)) &&
    (body.level === undefined || isOneOf(body.level, LEVELS)) &&
    (body.mode === undefined || isOneOf(body.mode, LESSON_MODES)) &&
    (body.learnerType === undefined || isOneOf(body.learnerType, LEARNER_TYPES)) &&
    (body.attachment === undefined || isLearnAttachment(body.attachment))
  );
}

function getProviderErrorMessage(err: unknown): ProviderErrorDetails {
  if (err instanceof Groq.APIError) {
    const nestedMessage =
      typeof err.error === "object" &&
      err.error &&
      "error" in err.error &&
      typeof (err.error as { error?: { message?: unknown } }).error?.message === "string"
        ? (err.error as { error: { message: string } }).error.message
        : undefined;

    if (err.status === 401) {
      return {
        status: 401,
        message: "Groq rejected the server API key configured for this app.",
      };
    }

    if (err.status === 429) {
      const retryMatch = nestedMessage?.match(/Please try again in ([^.]+)\./i);
      const retrySuffix = retryMatch ? ` Try again in about ${retryMatch[1]}.` : "";

      return {
        status: 429,
        message: `Groq rate limit reached for this project.${retrySuffix}`,
      };
    }

    return {
      status: err.status ?? 500,
      message: nestedMessage || err.message,
    };
  }

  if (err instanceof Error) {
    return {
      status: 500,
      message: err.message,
    };
  }

  return {
    status: 500,
    message: "Failed to generate a lesson right now.",
  };
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json(
      {
        success: false,
        error: "Server configuration error: GROQ_API_KEY is missing in .env.local",
      },
      { status: 500 }
    );
  }

  const groq = new Groq({ apiKey });
  let body: LearnRequestBody;

  try {
    const parsedBody: unknown = await req.json();

    if (!isLearnRequestBody(parsedBody)) {
      return NextResponse.json(
        {
          success: false,
          error: "Request body is invalid. Please send a topic and optional lesson settings.",
        },
        { status: 400 }
      );
    }

    body = parsedBody;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Request body must be valid JSON.",
      },
      { status: 400 }
    );
  }

  const { topic, level, mode, learnerType, attachment } = body;

  if (!topic && !attachment?.content) {
    return NextResponse.json(
      {
        success: false,
        error: "Add a question or attach some text to analyze first.",
      },
      { status: 400 }
    );
  }

  const systemPrompt = `You are NeuroMind — an elite AI learning companion built on neuroscience research about how humans master skills.

You deeply understand:
- The Fitts & Posner 3-stage model: Cognitive → Associative → Autonomous mastery
- How the brain selects and refines neural circuits through practice  
- VARK learner types: Visual (diagrams), Auditory (stories), Reading/Writing (text), Kinesthetic (hands-on)
- Spaced repetition and retrieval practice for long-term retention

Learner level: ${level || "beginner"}
Preferred learning style: ${learnerType || "balanced"}

CRITICAL: Return ONLY a valid JSON object. No markdown code fences. No text before or after the JSON.

Your explanation MUST be comprehensive and well-structured. Use this format for the "explanation" field — write it as rich markdown text:

## Overview
A clear, friendly intro paragraph (3-5 sentences). No jargon unless defined.

## Key Concepts
Break down the 3-5 most important ideas with sub-headings.

### [Concept Name]
2-4 sentences explaining this concept clearly...

### [Concept Name]
2-4 sentences...

## How It Works
A step-by-step or process explanation. Be thorough — 3-6 steps. Number them.

1. First step explanation...
2. Second step explanation...

## Real-World Example
Walk through a concrete, relatable example in 3-5 sentences. Make it vivid.

## Common Misconceptions
- **Myth:** [misconception] — **Truth:** [correction]
- **Myth:** [misconception] — **Truth:** [correction]

## Why It Matters
2-3 sentences on real-world importance.

The explanation must be 320-520 words. Use **bold** for key terms. Write warmly, like a brilliant tutor.

Required JSON structure (all fields required):
{
  "explanation": "Full structured markdown explanation as described above",
  "analogy": "A vivid 2-4 sentence real-world analogy. Walk through the comparison step by step — don't just say it is like X, show exactly how each part maps.",
  "brainfact": "A specific neuroscience insight about learning this topic — 1-2 sentences with actual science (brain regions, mechanisms, or research findings).",
  "checkQuestion": "One self-check comprehension question the learner should ask themselves after reading.",
  "quiz": [
    { "id": "q1", "question": "Question testing real understanding?", "options": ["Option A", "Option B", "Option C", "Option D"], "correct": 0, "explanation": "Why A is correct and why others are wrong — 2-3 sentences." },
    { "id": "q2", "question": "Question testing application?", "options": ["Option A", "Option B", "Option C", "Option D"], "correct": 2, "explanation": "Why C is correct — 2-3 sentences." },
    { "id": "q3", "question": "Question testing a misconception or applied knowledge?", "options": ["Option A", "Option B", "Option C", "Option D"], "correct": 1, "explanation": "Why B is correct — 2-3 sentences." }
  ],
  "nextSteps": ["Related topic 1", "Related topic 2", "Related topic 3"]
}`;

  const attachmentContext = attachment?.content
    ? `\n\nUse this attached source material as part of your analysis.\nAttached file: ${attachment.name || "Untitled"}${attachment.truncated ? "\nNote: only the first part of the file was attached, so acknowledge limits if needed." : ""}\n\nAttached content:\n"""\n${attachment.content}\n"""`
    : "";

  const userMessage =
    mode === "reteach"
      ? `I didn't understand "${topic || "this material"}". Explain it again using a COMPLETELY DIFFERENT approach and simpler language. Use different analogies, different examples, and a different structure. Be even more beginner-friendly.${attachmentContext}`
      : mode === "deeper"
      ? `Go much deeper on: ${topic || "the attached material"}. Cover advanced concepts, edge cases, nuances, and expert-level insights. Skip the basics — assume I already understand the fundamentals. Include real-world complexity, exceptions to the rules, and how experts actually think about this.${attachmentContext}`
      : `Teach me about: ${topic || "the attached material"}.${attachmentContext}`;

  try {
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      temperature: 0.7,
      max_tokens: 1800,
      response_format: { type: "json_object" },
    });

    const text = completion.choices[0]?.message?.content || "{}";
    let parsed: unknown;

    try {
      parsed = JSON.parse(text);
    } catch {
      console.error("Groq returned invalid JSON:", text);
      return NextResponse.json(
        {
          success: false,
          error: "Groq returned an invalid structured response. Please try again.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true, data: parsed });
  } catch (err) {
    console.error("Groq API error:", err);
    const { status, message } = getProviderErrorMessage(err);

    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status }
    );
  }
}
