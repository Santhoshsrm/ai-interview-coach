import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const trackEnum = z.enum(["ai-ml", "genai", "python", "data", "hr"]);
const difficultyEnum = z.enum(["fresher", "intermediate", "advanced"]);

const TRACK_LABELS: Record<z.infer<typeof trackEnum>, string> = {
  "ai-ml": "AI / ML Engineer",
  genai: "LLM / GenAI Engineer",
  python: "Python Developer",
  data: "Data Analyst",
  hr: "HR & Behavioral",
};

const attemptSchema = z.object({
  id: z.number(),
  track: z.string(),
  difficulty: z.string(),
  question: z.string(),
  answer: z.string(),
  score: z.number(),
  clarity: z.number(),
  depth: z.number(),
  structure: z.number(),
  verdict: z.string(),
  feedback: z.string(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  modelAnswer: z.string(),
  followUp: z.string(),
  createdAt: z.string(),
});

type AttemptRow = typeof schema.attempts.$inferSelect;

function toAttempt(row: AttemptRow): z.infer<typeof attemptSchema> {
  const parseList = (value: string): string[] => {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
    } catch {
      return [];
    }
  };
  return {
    id: row.id,
    track: row.track,
    difficulty: row.difficulty,
    question: row.question,
    answer: row.answer,
    score: row.score,
    clarity: row.clarity,
    depth: row.depth,
    structure: row.structure,
    verdict: row.verdict,
    feedback: row.feedback,
    strengths: parseList(row.strengths),
    improvements: parseList(row.improvements),
    modelAnswer: row.modelAnswer,
    followUp: row.followUp,
    createdAt: row.createdAt.toISOString(),
  };
}

const evaluationSchema = z.object({
  score: z.number().int().min(0).max(100),
  clarity: z.number().int().min(0).max(100),
  depth: z.number().int().min(0).max(100),
  structure: z.number().int().min(0).max(100),
  verdict: z.string().min(1).max(120),
  feedback: z.string().min(1).max(1600),
  strengths: z.array(z.string().min(1).max(220)).min(1).max(4),
  improvements: z.array(z.string().min(1).max(260)).min(1).max(4),
  modelAnswer: z.string().min(1).max(2400),
  followUp: z.string().min(1).max(400),
});

export const Actions = {
  getHome: defineAction({
    description:
      "Returns practice stats (total attempts, average and best score, per-track averages) and the most recent scored attempts.",
    request: z.object({}),
    response: z.object({
      total: z.number(),
      average: z.number().nullable(),
      best: z.number().nullable(),
      byTrack: z.array(
        z.object({ track: z.string(), count: z.number(), average: z.number() }),
      ),
      recent: z.array(attemptSchema),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.attempts)
        .orderBy(desc(schema.attempts.id));
      const total = rows.length;
      const average =
        total > 0 ? Math.round(rows.reduce((sum, r) => sum + r.score, 0) / total) : null;
      const best = total > 0 ? Math.max(...rows.map((r) => r.score)) : null;
      const grouped = new Map<string, { count: number; sum: number }>();
      for (const row of rows) {
        const entry = grouped.get(row.track) ?? { count: 0, sum: 0 };
        entry.count += 1;
        entry.sum += row.score;
        grouped.set(row.track, entry);
      }
      return {
        total,
        average,
        best,
        byTrack: [...grouped.entries()].map(([track, v]) => ({
          track,
          count: v.count,
          average: Math.round(v.sum / v.count),
        })),
        recent: rows.slice(0, 30).map(toAttempt),
      };
    },
  }),

  evaluateAnswer: defineAction({
    description:
      "Scores a candidate's interview answer with AI feedback, strengths, improvements, a model answer outline and a follow-up question, and saves the attempt.",
    request: z.object({
      track: trackEnum,
      difficulty: difficultyEnum,
      question: z.string().trim().min(3).max(600),
      answer: z.string().trim().min(10, "Write at least a couple of sentences so the coach can score you.").max(6000),
    }),
    response: z.object({ attempt: attemptSchema }),
    async handler(ctx, args) {
      const evaluation = await ctx.inference.complete(
        [
          `You are a tough but encouraging interview coach preparing a fresher candidate for a ${TRACK_LABELS[args.track]} role. Difficulty level: ${args.difficulty}.`,
          "",
          `Interview question: ${args.question}`,
          "",
          `Candidate's answer: ${args.answer}`,
          "",
          "Score honestly against what a real interviewer at this level expects: a vague or one-line answer scores low (under 40), a correct but generic answer scores 50-65, a specific answer with examples, trade-offs or measurable results scores 75+, and only an excellent, structured, example-rich answer scores 90+.",
          "clarity = how clearly and concisely the answer communicates. depth = technical correctness and depth (for HR questions, depth of self-awareness and concrete examples). structure = how well organised the answer is (STAR for behavioral questions).",
          "verdict is one short punchy line a coach would say. feedback explains the score in plain, simple English and names the single biggest fix first.",
          "strengths and improvements are short, specific bullet points tied to what the candidate actually wrote — never generic filler.",
          "modelAnswer is a strong sample answer the candidate can learn from, written in first person. Do not invent facts about the candidate's life; where a personal example belongs, write a bracketed placeholder like [your project name] or [a result you achieved].",
          "followUp is the natural next question a real interviewer would ask after this answer.",
          "If the answer is written partly in Tanglish or another language, still score the content fairly and give feedback in simple English.",
        ].join("\n"),
        { schema: evaluationSchema, timeout_secs: 120 },
      );
      const db = ctx.db<typeof schema>();
      const [inserted] = await db
        .insert(schema.attempts)
        .values({
          track: args.track,
          difficulty: args.difficulty,
          question: args.question,
          answer: args.answer,
          score: evaluation.score,
          clarity: evaluation.clarity,
          depth: evaluation.depth,
          structure: evaluation.structure,
          verdict: evaluation.verdict,
          feedback: evaluation.feedback,
          strengths: JSON.stringify(evaluation.strengths),
          improvements: JSON.stringify(evaluation.improvements),
          modelAnswer: evaluation.modelAnswer,
          followUp: evaluation.followUp,
        })
        .returning();
      if (!inserted) throw new Error("Could not save your attempt. Try again.");
      ctx.invalidateQueries();
      return { attempt: toAttempt(inserted) };
    },
  }),

  generateQuestion: defineAction({
    description:
      "Generates a fresh interview question for a track and difficulty, with a hint and what the interviewer is looking for.",
    request: z.object({
      track: trackEnum,
      difficulty: difficultyEnum,
      avoid: z.array(z.string().max(600)).max(12).default([]),
    }),
    response: z.object({
      question: z.string(),
      hint: z.string(),
      lookingFor: z.string(),
    }),
    async handler(ctx, args) {
      const result = await ctx.inference.complete(
        [
          `Generate one realistic interview question for a ${TRACK_LABELS[args.track]} role at ${args.difficulty} level. The candidate is a fresher (0-2 years experience) with a B.Tech in AI who has built ML and LLM app projects.`,
          args.avoid.length > 0
            ? `Do not repeat or closely rephrase any of these questions already asked:\n${args.avoid.map((q) => `- ${q}`).join("\n")}`
            : "",
          "The question should be answerable verbally in 1-3 minutes and should test understanding, not memorised definitions alone. Mix theory with practical scenario questions.",
          "hint is one short nudge that helps the candidate start without giving the answer away. lookingFor describes in one or two sentences what a strong answer covers.",
        ]
          .filter(Boolean)
          .join("\n\n"),
        {
          schema: z.object({
            question: z.string().min(5).max(600),
            hint: z.string().min(1).max(400),
            lookingFor: z.string().min(1).max(500),
          }),
          timeout_secs: 90,
        },
      );
      return result;
    },
  }),

  chatWithAssistant: defineAction({
    description:
      "Chats with the Coach Assistant about using the app, interview preparation tips, simple concept explanations, and a practice plan based on saved progress.",
    request: z.object({
      message: z.string().trim().min(1, "Type a message for the assistant first.").max(1000),
      history: z
        .array(
          z.object({
            role: z.enum(["user", "assistant"]),
            content: z.string().trim().min(1).max(2000),
          }),
        )
        .max(12)
        .default([]),
      track: trackEnum,
      difficulty: difficultyEnum,
      currentQuestion: z.string().trim().max(600).default(""),
      answerInProgress: z.boolean().default(false),
    }),
    response: z.object({
      reply: z.string(),
      suggestions: z.array(z.string()),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.attempts)
        .orderBy(desc(schema.attempts.id));
      const total = rows.length;
      let progress: string;
      if (total === 0) {
        progress =
          "Saved progress: no scored attempts yet. Do not invent any scores or history; if a plan is asked for, suggest a sensible starting routine and say it will get personalised once attempts are saved.";
      } else {
        const avg = (values: number[]) =>
          Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
        const grouped = new Map<string, number[]>();
        for (const row of rows) {
          const list = grouped.get(row.track) ?? [];
          list.push(row.score);
          grouped.set(row.track, list);
        }
        const byTrack = [...grouped.entries()]
          .map(
            ([track, scores]) =>
              `${TRACK_LABELS[track as keyof typeof TRACK_LABELS] ?? track}: ${scores.length} attempt(s), average ${avg(scores)}`,
          )
          .join("; ");
        const recent = rows
          .slice(0, 5)
          .map(
            (row) =>
              `${TRACK_LABELS[row.track as keyof typeof TRACK_LABELS] ?? row.track} scored ${row.score} (${row.verdict})`,
          )
          .join("; ");
        progress = [
          `Saved progress: ${total} scored attempt(s), overall average ${avg(rows.map((r) => r.score))}, best ${Math.max(...rows.map((r) => r.score))}.`,
          `By track: ${byTrack}.`,
          `Sub-score averages: clarity ${avg(rows.map((r) => r.clarity))}, depth ${avg(rows.map((r) => r.depth))}, structure ${avg(rows.map((r) => r.structure))}.`,
          `Most recent attempts: ${recent}.`,
          "Base any practice plan on this real progress, especially the weakest track and weakest sub-score. Never invent scores, attempts, or history beyond this.",
        ].join("\n");
      }

      const historyText =
        args.history.length > 0
          ? `Conversation so far:\n${args.history
              .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
              .join("\n")}\n\n`
          : "";

      const result = await ctx.inference.complete(
        [
          "You are the Coach Assistant inside the AI Interview Coach app, helping a fresher candidate (0-2 years experience) prepare for interviews. Be warm, practical and concise. Reply in the same style the user writes in: simple English normally, or friendly Tanglish if they write Tanglish. Plain text only, no markdown bold or headings; short dash lists are fine.",
          "",
          "How this app works (answer usage questions from this):",
          "- Five tracks: AI / ML, LLM / GenAI, Python, Data Analyst, HR Round. Three difficulty levels: Fresher, Intermediate, Advanced.",
          "- The question card has a hint button, Shuffle question (from a built-in bank), AI question (generates a fresh question), and a tap-to-start answer timer.",
          "- The user types an answer, or taps Speak answer for voice typing where the browser supports it. A strong answer is usually 80+ words with a concrete example.",
          "- Get my score sends the answer to the AI coach, which returns a score out of 100, clarity / depth / structure sub-scores, what worked, what to fix, a model answer to learn the shape from, and a follow-up question.",
          "- After scoring they can face the follow-up, take the next question, or retry the same one. Every scored attempt is saved in Practice history with progress by track at the top; attempts can be expanded, re-practised, or deleted.",
          "",
          `Current screen context: track = ${TRACK_LABELS[args.track]}, difficulty = ${args.difficulty}.`,
          args.currentQuestion
            ? `Question currently on screen: ${args.currentQuestion}`
            : "No question context available.",
          args.answerInProgress
            ? "The user has an unscored answer in progress for the current question right now."
            : "No unscored answer is in progress.",
          "",
          progress,
          "",
          "You can: explain how to use the coach, give interview preparation tips, explain technical or HR concepts simply with a small example, help structure an answer (frameworks like STAR, what points to cover), and build a practice plan from the saved progress.",
          "Hard rule: never write the user's assessed interview answer for them. If they ask you to answer the current on-screen question, or paste a question and ask for a ready-to-submit answer, do not provide a finished answer they could paste in. Instead give a short outline of what to cover, key points to think about, and one guiding question, and encourage them to write it in their own words and get it scored. Explaining the underlying concept in general learning terms is fine; composing their personal answer, story, or script is not. Never invent scores or history.",
          "",
          `${historyText}User's new message: ${args.message}`,
          "",
          "suggestions are 2-3 short follow-up prompts the user might tap next, each under 60 characters.",
        ].join("\n"),
        {
          schema: z.object({
            reply: z.string().min(1).max(3000),
            suggestions: z.array(z.string().min(1).max(80)).min(2).max(3),
          }),
          timeout_secs: 90,
        },
      );
      return result;
    },
  }),

  deleteAttempt: defineAction({
    description: "Deletes one saved practice attempt from the history.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.attempts).where(eq(schema.attempts.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
