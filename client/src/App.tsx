import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import {
  BarChart3,
  Bot,
  Brain,
  CheckCircle2,
  ChevronDown,
  Code2,
  Flame,
  Lightbulb,
  MessageCircle,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
  Target,
  Timer,
  Trash2,
  TrendingUp,
  Trophy,
  Users,
  X,
  XCircle,
} from "lucide-react";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const FIELDS = actionFields<typeof Actions>();

type Track = "ai-ml" | "genai" | "python" | "data" | "hr";
type Difficulty = "fresher" | "intermediate" | "advanced";
type Attempt = ApiResponse<typeof api, "getHome">["recent"][number];

const TRACKS: { id: Track; label: string; icon: typeof Brain }[] = [
  { id: "ai-ml", label: "AI / ML", icon: Brain },
  { id: "genai", label: "LLM / GenAI", icon: Bot },
  { id: "python", label: "Python", icon: Code2 },
  { id: "data", label: "Data Analyst", icon: BarChart3 },
  { id: "hr", label: "HR Round", icon: Users },
];

const TRACK_LABEL: Record<string, string> = {
  "ai-ml": "AI / ML Engineer",
  genai: "LLM / GenAI Engineer",
  python: "Python Developer",
  data: "Data Analyst",
  hr: "HR & Behavioral",
};

const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: "fresher", label: "Fresher" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
];

type BankQuestion = { q: string; hint: string };

const BANK: Record<Track, BankQuestion[]> = {
  "ai-ml": [
    { q: "Explain the difference between overfitting and underfitting, and how you would fix each one in a real project.", hint: "Think bias vs variance, then name concrete fixes: more data, regularization, simpler model." },
    { q: "Your model has 98% training accuracy but only 72% test accuracy. Walk me through how you would debug this.", hint: "Start with data leakage and train/test split, then regularization and cross-validation." },
    { q: "When would you choose precision over recall? Give one real example for each.", hint: "Spam filter vs disease detection is the classic pair — explain the cost of each error." },
    { q: "Explain how a random forest works to a non-technical manager in under a minute.", hint: "Many decision trees voting; mention bagging and why the crowd beats one tree." },
    { q: "How do you handle an imbalanced dataset where only 2% of examples are positive?", hint: "Resampling, class weights, SMOTE, and why accuracy is the wrong metric here." },
    { q: "Tell me about an ML project you built end to end. What was the hardest problem and how did you solve it?", hint: "Use STAR: problem, data, model choice, result, and one honest failure you fixed." },
    { q: "What is the difference between L1 and L2 regularization, and when does each one win?", hint: "L1 creates sparsity and does feature selection; L2 shrinks weights smoothly." },
    { q: "How would you explain gradient descent to someone who has never studied maths?", hint: "Walking downhill in fog, step size = learning rate, what happens if steps are too big." },
  ],
  genai: [
    { q: "What is RAG, and why would a company use it instead of fine-tuning a model on their documents?", hint: "Retrieval + generation; freshness, cost, citations vs behaviour change." },
    { q: "Explain tokens and context windows. Why do they matter when building an LLM app?", hint: "Cost, latency, and what happens when the conversation outgrows the window." },
    { q: "Your chatbot sometimes invents facts. What are three practical ways to reduce hallucinations?", hint: "Grounding with retrieved context, lower temperature, citations, and evaluation." },
    { q: "What is the difference between prompt engineering and fine-tuning? When is each the right tool?", hint: "Prompting changes instructions; fine-tuning changes behaviour. Cost and data needs differ." },
    { q: "How do embeddings work, and how would you use them to build semantic search over 10,000 documents?", hint: "Text to vectors, cosine similarity, chunking, vector database, top-k retrieval." },
    { q: "What is an AI agent? How is it different from a normal chatbot?", hint: "Planning, tool use, memory, loop of observe-act — give one concrete example." },
    { q: "How would you evaluate whether your LLM feature is actually good enough to ship?", hint: "Golden dataset, human rating, automated checks, latency and cost budgets." },
    { q: "Tell me about an LLM app you built. What broke first when real users tried it?", hint: "Be specific: prompt failures, edge cases, cost surprises, and your fix." },
  ],
  python: [
    { q: "What is the difference between a list and a tuple in Python, and when do you use each?", hint: "Mutability, hashing, performance, and using tuples as dict keys." },
    { q: "Explain decorators in Python with a small real-world example.", hint: "Functions wrapping functions; logging, timing, or auth checks are good examples." },
    { q: "What does the GIL do, and how does it affect multithreading in Python?", hint: "One thread executes bytecode at a time; CPU-bound vs IO-bound workloads." },
    { q: "How do you find the second largest number in a list without sorting it? Talk through your approach.", hint: "Single pass tracking top two; mention time complexity O(n)." },
    { q: "What is the difference between deep copy and shallow copy? When has it bitten you?", hint: "Nested structures share references in a shallow copy — give the bug it causes." },
    { q: "Explain how you would structure a small Python project so another developer can maintain it.", hint: "Modules, virtualenv, requirements, tests, README, config vs code." },
    { q: "What are generators, and why are they useful for large files?", hint: "Lazy evaluation with yield; memory stays flat on huge inputs." },
    { q: "How do you debug a Python program that works on your machine but fails in production?", hint: "Logs, environment differences, versions, reproducing locally, error tracebacks." },
  ],
  data: [
    { q: "Sales dropped 20% last month. Walk me through how you would find out why.", hint: "Segment by region, product, channel; check seasonality and data quality first." },
    { q: "What is the difference between INNER JOIN and LEFT JOIN in SQL? Give an example.", hint: "Matching rows only vs keeping all left rows with NULLs." },
    { q: "How do you clean a messy Excel sheet with duplicates, missing values and mixed date formats?", hint: "Profile first, then dedupe, decide missing-value strategy, standardise formats." },
    { q: "Explain mean vs median to a business stakeholder. When does the median tell a better story?", hint: "Outliers skew the mean — salary and house prices are the classic examples." },
    { q: "What charts would you use to show revenue trend, category share, and correlation? Why?", hint: "Line for trend, bar for share, scatter for correlation — and why pie charts mislead." },
    { q: "Write the logic for finding customers who ordered in January but not in February.", hint: "Think anti-join or NOT EXISTS; explain it step by step." },
    { q: "How do you make sure a dashboard number is correct before sharing it with leadership?", hint: "Reconcile with source, sanity checks, define the metric precisely." },
    { q: "Tell me about a time your analysis changed a decision. What did you find?", hint: "STAR format with the number that mattered." },
  ],
  hr: [
    { q: "Tell me about yourself.", hint: "60-90 seconds: education, strongest projects, skills, and what you want next." },
    { q: "Why should we hire you as a fresher over someone with experience?", hint: "Energy, fast learning, recent projects — back every claim with an example." },
    { q: "What is your biggest weakness, and what are you doing about it?", hint: "Pick a real, fixable one and show the system you built to improve." },
    { q: "Tell me about a time you faced a tough problem in a project. How did you handle it?", hint: "STAR: situation, task, action, result. Own your part honestly." },
    { q: "Where do you see yourself in three years?", hint: "Connect your growth to this company's work, not just a title." },
    { q: "Why do you want to work in Dubai / relocate for this role?", hint: "Show research on the market and commitment, not just salary." },
    { q: "What are your salary expectations?", hint: "Give a researched range, show flexibility, and tie it to the role's value." },
    { q: "Do you have any questions for us?", hint: "Ask about the team, the first 90 days, and how success is measured." },
  ],
};

function pickQuestion(track: Track, exclude?: string): BankQuestion {
  const pool = BANK[track].filter((item) => item.q !== exclude);
  const list = pool.length > 0 ? pool : BANK[track];
  return list[Math.floor(Math.random() * list.length)] ?? BANK[track][0]!;
}

function scoreColor(score: number): string {
  if (score >= 75) return "var(--accent)";
  if (score >= 50) return "var(--amber)";
  return "var(--danger)";
}

function ScoreRing({ score, size = 104 }: { score: number; size?: number }) {
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.max(0, Math.min(100, score)) / 100) * circumference;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={scoreColor(score)}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-[family-name:var(--font-display)] text-3xl font-extrabold leading-none text-[var(--text)]">
          {score}
        </span>
        <span className="text-[11px] font-medium text-[var(--dim)]">/ 100</span>
      </div>
    </div>
  );
}

function SubScore({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-[var(--text)]">{label}</span>
        <span className="text-sm font-bold" style={{ color: scoreColor(value) }}>
          {value}
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${value}%`, background: scoreColor(value) }}
        />
      </div>
    </div>
  );
}

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type ChatMessage = { role: "user" | "assistant"; content: string };

const CHAT_WELCOME: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I am your Coach Assistant. Ask me how scoring works, get a practice plan from your saved progress, or ask me to explain any concept simply. I will help you prepare — your scored answers stay your own words.",
};

const CHAT_STARTERS = [
  "Plan my practice",
  "How does scoring work?",
  "Explain RAG simply",
  "Tips for the HR round",
];

export function App() {
  const queryClient = useQueryClient();
  const home = useQuery({ queryKey: ["home"], queryFn: () => api.getHome({}) });

  const [track, setTrack] = useState<Track>("ai-ml");
  const [difficulty, setDifficulty] = useState<Difficulty>("fresher");
  const [question, setQuestion] = useState<BankQuestion>(() => BANK["ai-ml"][0]!);
  const [lookingFor, setLookingFor] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [answer, setAnswer] = useState("");
  const [answerError, setAnswerError] = useState("");
  const [result, setResult] = useState<Attempt | null>(null);
  const [showModel, setShowModel] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [timerOn, setTimerOn] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([CHAT_WELCOME]);
  const [chatInput, setChatInput] = useState("");
  const [chatError, setChatError] = useState("");
  const [chatSuggestions, setChatSuggestions] = useState<string[]>(CHAT_STARTERS);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!timerOn) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerOn]);

  useEffect(() => {
    if (!chatOpen) return;
    const el = chatScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chatOpen, chatMessages]);

  const resetRound = (next: BankQuestion, looking?: string | null) => {
    setQuestion(next);
    setLookingFor(looking ?? null);
    setShowHint(false);
    setAnswer("");
    setAnswerError("");
    setResult(null);
    setShowModel(false);
    setSeconds(0);
    setTimerOn(false);
  };

  const changeTrack = (next: Track) => {
    setTrack(next);
    resetRound(pickQuestion(next));
  };

  const evaluate = useMutation({
    mutationFn: () =>
      api.evaluateAnswer({ track, difficulty, question: question.q, answer: answer.trim() }),
    onSuccess: ({ attempt }) => {
      setResult(attempt);
      setTimerOn(false);
      queryClient.invalidateQueries({ queryKey: ["home"] });
      window.setTimeout(
        () => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
        80,
      );
    },
    onError: (error) => setAnswerError(error.message),
  });

  const aiQuestion = useMutation({
    mutationFn: () =>
      api.generateQuestion({
        track,
        difficulty,
        avoid: [question.q, ...(home.data?.recent.slice(0, 6).map((a) => a.question) ?? [])],
      }),
    onSuccess: (data) => resetRound({ q: data.question, hint: data.hint }, data.lookingFor),
    onError: (error) => setAnswerError(error.message),
  });

  const deleteAttempt = useMutation({
    mutationFn: (id: number) => api.deleteAttempt({ id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["home"] }),
    onError: () => {},
  });

  const chat = useMutation({
    mutationFn: (message: string) =>
      api.chatWithAssistant({
        message,
        history: chatMessages.slice(-10),
        track,
        difficulty,
        currentQuestion: question.q,
        answerInProgress: answer.trim().length > 0 && !result,
      }),
    onSuccess: (data) => {
      setChatMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      setChatSuggestions(data.suggestions);
    },
    onError: (error) => setChatError(error.message),
  });

  const sendChat = (raw: string) => {
    const message = raw.trim();
    if (!message) {
      setChatError("Type a message for the assistant first.");
      return;
    }
    if (chat.isPending) return;
    setChatError("");
    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", content: message }]);
    chat.mutate(message);
  };

  const submit = () => {
    if (answer.trim().length < 10) {
      setAnswerError("Write at least a couple of sentences so the coach can score you.");
      return;
    }
    setAnswerError("");
    evaluate.mutate();
  };

  const toggleVoice = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const ctor = (
      window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }
    ).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;
    if (!ctor) {
      setAnswerError("Voice typing is not supported in this browser — type your answer instead.");
      return;
    }
    const recognition = new ctor();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.continuous = true;
    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i]?.[0]?.transcript ?? "";
      }
      if (transcript.trim()) {
        setAnswer((prev) => (prev.trim() ? `${prev.trim()} ${transcript.trim()}` : transcript.trim()));
      }
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
    setAnswerError("");
  };

  const wordCount = useMemo(
    () => (answer.trim() ? answer.trim().split(/\s+/).length : 0),
    [answer],
  );
  const timerLabel = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const data = home.data;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto w-full max-w-3xl px-4 pb-16">
        {/* Stats strip */}
        <section aria-label="Your practice stats" className="flex items-stretch gap-3 pt-5">
          <div className="flex-1 rounded-[var(--radius)] bg-[var(--surface)] px-4 py-3">
            <div className="flex items-center gap-1.5 text-[var(--dim)]">
              <Target size={14} aria-hidden />
              <span className="text-xs font-semibold">Attempts</span>
            </div>
            <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold leading-none">
              {data ? data.total : "–"}
            </p>
          </div>
          <div className="flex-1 rounded-[var(--radius)] bg-[var(--surface)] px-4 py-3">
            <div className="flex items-center gap-1.5 text-[var(--dim)]">
              <TrendingUp size={14} aria-hidden />
              <span className="text-xs font-semibold">Average</span>
            </div>
            <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold leading-none">
              {data?.average ?? "–"}
            </p>
          </div>
          <div className="flex-1 rounded-[var(--radius)] bg-[var(--surface)] px-4 py-3">
            <div className="flex items-center gap-1.5 text-[var(--dim)]">
              <Trophy size={14} aria-hidden />
              <span className="text-xs font-semibold">Best</span>
            </div>
            <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold leading-none">
              {data?.best ?? "–"}
            </p>
          </div>
        </section>

        {/* Track picker */}
        <section aria-label="Choose interview track" className="mt-6">
          <div className="flex flex-wrap gap-2">
            {TRACKS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => changeTrack(id)}
                aria-pressed={track === id}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                  track === id
                    ? "bg-[var(--accent-bright)] text-[var(--on-accent)]"
                    : "bg-[var(--surface)] text-[var(--dim)]"
                }`}
              >
                <Icon size={16} aria-hidden />
                {label}
              </button>
            ))}
          </div>
          <div
            className="mt-3 grid grid-cols-3 overflow-hidden rounded-full bg-[var(--surface)] p-1"
            role="group"
            aria-label="Difficulty"
          >
            {DIFFICULTIES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setDifficulty(id)}
                aria-pressed={difficulty === id}
                className={`rounded-full px-2 py-1.5 text-sm font-semibold transition-colors ${
                  difficulty === id
                    ? "bg-[var(--text)] text-[var(--bg)]"
                    : "text-[var(--dim)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* Question card */}
        <section
          aria-label="Interview question"
          className="mt-5 rounded-[calc(var(--radius)+6px)] bg-[var(--surface)] p-5 sm:p-7"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
              {TRACK_LABEL[track]} · {DIFFICULTIES.find((d) => d.id === difficulty)?.label}
            </span>
            <button
              type="button"
              onClick={() => setTimerOn((on) => !on)}
              aria-label={timerOn ? "Pause answer timer" : "Start answer timer"}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold tabular-nums ${
                timerOn
                  ? "bg-[var(--amber)] text-[var(--on-accent)]"
                  : "bg-[var(--surface-2)] text-[var(--dim)]"
              }`}
            >
              <Timer size={15} aria-hidden />
              {timerLabel}
            </button>
          </div>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold leading-snug sm:text-3xl">
            {question.q}
          </h1>

          {showHint ? (
            <div className="mt-4 rounded-[var(--radius)] bg-[var(--surface-2)] px-4 py-3 text-sm leading-relaxed">
              <span className="font-bold">Hint: </span>
              {question.hint}
              {lookingFor ? (
                <p className="mt-2">
                  <span className="font-bold">Interviewer wants: </span>
                  {lookingFor}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-3.5 py-2 text-sm font-semibold text-[var(--text)]"
            >
              <Lightbulb size={16} aria-hidden />
              {showHint ? "Hide hint" : "Show hint"}
            </button>
            <button
              type="button"
              onClick={() => resetRound(pickQuestion(track, question.q))}
              className="flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-3.5 py-2 text-sm font-semibold text-[var(--text)]"
            >
              <Shuffle size={16} aria-hidden />
              Shuffle question
            </button>
            <button
              type="button"
              onClick={() => aiQuestion.mutate()}
              disabled={aiQuestion.isPending}
              className="flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-3.5 py-2 text-sm font-semibold text-[var(--text)] disabled:opacity-50"
            >
              <Sparkles size={16} aria-hidden />
              {aiQuestion.isPending ? "Thinking…" : "AI question"}
            </button>
          </div>

          <label htmlFor="answer" className="mt-6 block text-sm font-bold">
            Your answer
          </label>
          <textarea
            {...FIELDS.evaluateAnswer.answer}
            id="answer"
            value={answer}
            onChange={(event) => {
              setAnswer(event.target.value);
              if (answerError) setAnswerError("");
            }}
            rows={7}
            placeholder="Answer like you are speaking to the interviewer. Give an example, mention a project, add a number where you can…"
            className="mt-2 w-full resize-y rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base leading-relaxed text-[var(--text)] placeholder:text-[var(--dim)] focus:border-[var(--accent)] focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[var(--dim)]">
              {wordCount} {wordCount === 1 ? "word" : "words"}
              {wordCount > 0 && wordCount < 40 ? " · a strong answer is usually 80+ words" : ""}
            </span>
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={listening}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold ${
                listening
                  ? "bg-[var(--danger)] text-white"
                  : "bg-[var(--surface-2)] text-[var(--text)]"
              }`}
            >
              {listening ? <MicOff size={16} aria-hidden /> : <Mic size={16} aria-hidden />}
              {listening ? "Stop listening" : "Speak answer"}
            </button>
          </div>
          {answerError ? (
            <p role="alert" className="mt-2 text-sm font-medium text-[var(--danger)]">
              {answerError}
            </p>
          ) : null}
          <button
            type="button"
            onClick={submit}
            disabled={evaluate.isPending}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent-bright)] px-6 py-3.5 font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--on-accent)] disabled:opacity-60"
          >
            <Flame size={20} aria-hidden />
            {evaluate.isPending ? "Coach is scoring…" : "Get my score"}
          </button>
        </section>

        {/* Feedback */}
        {result ? (
          <section
            ref={resultRef}
            aria-label="Coach feedback"
            className="mt-5 scroll-mt-4 rounded-[calc(var(--radius)+6px)] bg-[var(--surface)] p-5 sm:p-7"
          >
            <div className="flex items-center gap-5">
              <ScoreRing score={result.score} />
              <div className="min-w-0">
                <p className="font-[family-name:var(--font-display)] text-xl font-extrabold leading-tight sm:text-2xl">
                  {result.verdict}
                </p>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  {TRACK_LABEL[result.track] ?? result.track} ·{" "}
                  {DIFFICULTIES.find((d) => d.id === result.difficulty)?.label ??
                    result.difficulty}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <SubScore label="Clarity" value={result.clarity} />
              <SubScore label="Depth" value={result.depth} />
              <SubScore label="Structure" value={result.structure} />
            </div>

            <p className="mt-6 leading-relaxed">{result.feedback}</p>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <h2 className="flex items-center gap-1.5 font-[family-name:var(--font-display)] text-base font-bold">
                  <CheckCircle2 size={17} aria-hidden className="text-[var(--accent)]" />
                  What worked
                </h2>
                <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
                  {result.strengths.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="flex items-center gap-1.5 font-[family-name:var(--font-display)] text-base font-bold">
                  <XCircle size={17} aria-hidden className="text-[var(--amber)]" />
                  Fix these
                </h2>
                <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
                  {result.improvements.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--amber)]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowModel((v) => !v)}
              aria-expanded={showModel}
              className="mt-6 flex w-full items-center justify-between rounded-[var(--radius)] bg-[var(--surface-2)] px-4 py-3 text-left font-[family-name:var(--font-display)] text-base font-bold"
            >
              Model answer — learn the shape
              <ChevronDown
                size={18}
                aria-hidden
                className={`transition-transform ${showModel ? "rotate-180" : ""}`}
              />
            </button>
            {showModel ? (
              <div className="mt-3 whitespace-pre-line rounded-[var(--radius)] border border-[var(--border)] px-4 py-3 leading-relaxed">
                {result.modelAnswer}
              </div>
            ) : null}

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() =>
                  resetRound({ q: result.followUp, hint: "The interviewer is digging deeper — build on your last answer with a concrete example." })
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--accent-bright)] px-5 py-3 font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--on-accent)]"
              >
                <Sparkles size={18} aria-hidden />
                Face the follow-up
              </button>
              <button
                type="button"
                onClick={() => resetRound(pickQuestion(track, question.q))}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-5 py-3 font-[family-name:var(--font-display)] text-base font-bold text-[var(--text)]"
              >
                <Shuffle size={18} aria-hidden />
                Next question
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnswer("");
                  setResult(null);
                  setShowModel(false);
                  setSeconds(0);
                }}
                className="flex items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-5 py-3 font-[family-name:var(--font-display)] text-base font-bold text-[var(--text)]"
              >
                <RotateCcw size={18} aria-hidden />
                Retry
              </button>
            </div>
            <p className="mt-3 text-sm text-[var(--dim)]">
              <span className="font-semibold text-[var(--text)]">Follow-up waiting:</span>{" "}
              {result.followUp}
            </p>
          </section>
        ) : null}

        {/* Per-track progress */}
        {data && data.byTrack.length > 0 ? (
          <section aria-label="Progress by track" className="mt-8">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold">
              Progress by track
            </h2>
            <div className="mt-3 space-y-3 rounded-[calc(var(--radius)+6px)] bg-[var(--surface)] p-5">
              {data.byTrack.map((row) => (
                <div key={row.track}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-semibold">
                      {TRACK_LABEL[row.track] ?? row.track}
                    </span>
                    <span className="text-sm text-[var(--dim)]">
                      {row.count} {row.count === 1 ? "attempt" : "attempts"} · avg{" "}
                      <span className="font-bold" style={{ color: scoreColor(row.average) }}>
                        {row.average}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${row.average}%`, background: scoreColor(row.average) }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* History */}
        <section aria-label="Practice history" className="mt-8">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold">
            Practice history
          </h2>
          {home.isPending ? (
            <p className="mt-3 text-sm text-[var(--dim)]">Loading your attempts…</p>
          ) : home.isError ? (
            <div className="mt-3 rounded-[var(--radius)] bg-[var(--surface)] p-5">
              <p className="text-sm">Could not load your history.</p>
              <button
                type="button"
                onClick={() => home.refetch()}
                className="mt-3 rounded-full bg-[var(--surface-2)] px-4 py-2 text-sm font-semibold"
              >
                Try again
              </button>
            </div>
          ) : data && data.recent.length === 0 ? (
            <p className="mt-3 rounded-[var(--radius)] bg-[var(--surface)] p-5 text-sm leading-relaxed text-[var(--dim)]">
              No attempts yet. Answer the question above and hit{" "}
              <span className="font-semibold text-[var(--text)]">Get my score</span> — your
              scores and feedback will live here so you can watch yourself improve.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {data?.recent.map((attempt) => {
                const expanded = expandedId === attempt.id;
                return (
                  <li
                    key={attempt.id}
                    className="rounded-[var(--radius)] bg-[var(--surface)] px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-[family-name:var(--font-display)] text-base font-extrabold"
                        style={{
                          background: "var(--surface-2)",
                          color: scoreColor(attempt.score),
                        }}
                        aria-label={`Score ${attempt.score} out of 100`}
                      >
                        {attempt.score}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : attempt.id)}
                        aria-expanded={expanded}
                        className="min-w-0 flex-1 text-left"
                      >
                        <span className="block truncate font-semibold">{attempt.question}</span>
                        <span className="mt-0.5 block text-xs text-[var(--dim)]">
                          {TRACK_LABEL[attempt.track] ?? attempt.track} ·{" "}
                          {new Date(attempt.createdAt).toLocaleDateString(undefined, {
                            day: "numeric",
                            month: "short",
                          })}{" "}
                          · {attempt.verdict}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAttempt.mutate(attempt.id)}
                        aria-label={`Delete attempt: ${attempt.question}`}
                        className="shrink-0 rounded-full p-2 text-[var(--dim)]"
                      >
                        <Trash2 size={17} aria-hidden />
                      </button>
                    </div>
                    {expanded ? (
                      <div className="mt-3 space-y-3 border-t border-[var(--border)] pt-3 text-sm leading-relaxed">
                        <p>
                          <span className="font-bold">Your answer: </span>
                          {attempt.answer}
                        </p>
                        <p>
                          <span className="font-bold">Coach: </span>
                          {attempt.feedback}
                        </p>
                        <div className="grid gap-3 sm:grid-cols-3">
                          <SubScore label="Clarity" value={attempt.clarity} />
                          <SubScore label="Depth" value={attempt.depth} />
                          <SubScore label="Structure" value={attempt.structure} />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            resetRound({
                              q: attempt.question,
                              hint: "Second attempt — apply the coach's fixes from last time.",
                            })
                          }
                          className="flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-3.5 py-2 text-sm font-semibold"
                        >
                          <RotateCcw size={15} aria-hidden />
                          Practice this again
                        </button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

      {/* Coach Assistant chatbot */}
      {chatOpen ? (
        <section
          role="dialog"
          aria-label="Coach Assistant chat"
          className="fixed inset-x-3 bottom-safe-offset-20 z-50 flex max-h-[min(34rem,calc(100dvh-7rem))] flex-col overflow-hidden rounded-[calc(var(--radius)+6px)] border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:inset-x-auto sm:right-5 sm:w-[24rem]"
        >
          <div className="flex items-center gap-3 bg-[var(--accent-bright)] px-4 py-3 text-[var(--on-accent)]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--on-accent)] text-[var(--accent-bright)]">
              <Bot size={19} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-[family-name:var(--font-display)] text-base font-extrabold leading-tight">
                Coach Assistant
              </p>
              <p className="truncate text-xs font-medium opacity-80">
                Tips, concepts &amp; your practice plan
              </p>
            </div>
            <button
              type="button"
              aria-label="Clear chat"
              onClick={() => {
                setChatMessages([CHAT_WELCOME]);
                setChatSuggestions(CHAT_STARTERS);
                setChatError("");
              }}
              className="shrink-0 rounded-full p-2"
            >
              <Trash2 size={17} aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Close Coach Assistant"
              onClick={() => setChatOpen(false)}
              className="shrink-0 rounded-full p-2"
            >
              <X size={19} aria-hidden />
            </button>
          </div>

          <div
            ref={chatScrollRef}
            aria-live="polite"
            className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            {chatMessages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <p
                  className={`max-w-[85%] whitespace-pre-line rounded-[var(--radius)] px-3.5 py-2.5 text-sm leading-relaxed ${
                    message.role === "user"
                      ? "bg-[var(--accent-bright)] font-medium text-[var(--on-accent)]"
                      : "bg-[var(--surface-2)] text-[var(--text)]"
                  }`}
                >
                  {message.content}
                </p>
              </div>
            ))}
            {chat.isPending ? (
              <p className="text-sm font-medium text-[var(--dim)]">Coach is thinking…</p>
            ) : null}
          </div>

          <div className="border-t border-[var(--border)] px-4 py-3">
            <div className="flex flex-wrap gap-1.5">
              {chatSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={chat.isPending}
                  onClick={() => sendChat(suggestion)}
                  className="rounded-full bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
            {chatError ? (
              <p role="alert" className="mt-2 text-sm font-medium text-[var(--danger)]">
                {chatError}
              </p>
            ) : null}
            <form
              className="mt-3 flex items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                sendChat(chatInput);
              }}
            >
              <label htmlFor="chat-input" className="sr-only">
                Message the Coach Assistant
              </label>
              <textarea
                {...FIELDS.chatWithAssistant.message}
                id="chat-input"
                value={chatInput}
                onChange={(event) => {
                  setChatInput(event.target.value);
                  if (chatError) setChatError("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendChat(chatInput);
                  }
                }}
                rows={2}
                placeholder="Ask about practice, scoring, concepts…"
                className="min-w-0 flex-1 resize-none rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-base leading-relaxed text-[var(--text)] placeholder:text-[var(--dim)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={chat.isPending}
                className="flex shrink-0 items-center justify-center rounded-full bg-[var(--accent-bright)] p-3 text-[var(--on-accent)] disabled:opacity-50"
              >
                <Send size={18} aria-hidden />
              </button>
            </form>
          </div>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setChatOpen((open) => !open)}
        aria-expanded={chatOpen}
        aria-label={chatOpen ? "Close Coach Assistant" : "Open Coach Assistant chat"}
        className="fixed bottom-safe-offset-4 right-4 z-50 flex items-center gap-2 rounded-full bg-[var(--accent-bright)] px-4 py-3 font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--on-accent)] shadow-xl sm:right-5"
      >
        {chatOpen ? <X size={20} aria-hidden /> : <MessageCircle size={20} aria-hidden />}
        {chatOpen ? "Close" : "Ask Coach"}
      </button>
    </div>
  );
}
