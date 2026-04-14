"use client";

import Image from "next/image";
import {
  type CSSProperties,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import styles from "./page.module.css";

type Theme = "dark" | "light";
type Level = "beginner" | "intermediate" | "advanced";
type LearnerType = "visual" | "auditory" | "reading" | "kinesthetic" | "balanced";
type Phase = "idle" | "loading" | "explained" | "quiz" | "result";
type LessonMode = "explain" | "reteach" | "deeper";

interface QuizItem {
  id: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

interface LearningData {
  explanation?: string;
  analogy?: string;
  brainfact?: string;
  checkQuestion?: string;
  quiz?: QuizItem[];
  nextSteps?: string[];
}

interface QuizAnswer {
  questionId: string;
  selected: number;
  correct: boolean;
}

interface UploadedAttachment {
  name: string;
  type: string;
  content: string;
  truncated: boolean;
}

interface IconProps {
  className?: string;
}

const THEME_STORAGE_KEY = "neuromind-theme";
const MOBILE_QUERY = "(max-width: 980px)";
const MAX_ATTACHMENT_BYTES = 250_000;
const MAX_ATTACHMENT_CHARS = 12_000;
const TEXT_ATTACHMENT_EXTENSIONS =
  /\.(txt|md|markdown|csv|json|js|jsx|ts|tsx|css|scss|html|xml|yml|yaml|py|rb|php|java|c|h|cpp|hpp|sql|log)$/i;

function canAnalyzeAttachment(file: File) {
  return (
    file.type.startsWith("text/") ||
    [
      "application/json",
      "application/xml",
      "application/javascript",
      "application/x-javascript",
    ].includes(file.type) ||
    TEXT_ATTACHMENT_EXTENSIONS.test(file.name)
  );
}

function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function inline(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function parseMarkdown(text: string): string {
  if (!text.trim()) return "";

  const lines = text.split("\n");
  const output: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      output.push("</ul>");
      inUl = false;
    }

    if (inOl) {
      output.push("</ol>");
      inOl = false;
    }
  };

  const sectionCodes: Record<string, string> = {
    Overview: "01",
    "Key Concepts": "02",
    "How It Works": "03",
    "Real-World Example": "04",
    "Real Example": "04",
    "Common Misconceptions": "05",
    "Why It Matters": "06",
  };

  for (const line of lines) {
    if (/^## (.+)$/.test(line)) {
      closeLists();
      const title = line.replace(/^## /, "");
      const glyph = sectionCodes[title] || "•";
      output.push(
        `<h2><span class="section-glyph">${glyph}</span>${inline(title)}</h2>`,
      );
      continue;
    }

    if (/^### (.+)$/.test(line)) {
      closeLists();
      output.push(`<h3>${inline(line.replace(/^### /, ""))}</h3>`);
      continue;
    }

    if (/^\d+\. (.+)$/.test(line)) {
      if (!inOl) {
        closeLists();
        output.push("<ol>");
        inOl = true;
      }

      output.push(`<li>${inline(line.replace(/^\d+\. /, ""))}</li>`);
      continue;
    }

    if (/^- (.+)$/.test(line)) {
      if (!inUl) {
        closeLists();
        output.push("<ul>");
        inUl = true;
      }

      output.push(`<li>${inline(line.replace(/^- /, ""))}</li>`);
      continue;
    }

    if (/^> (.+)$/.test(line)) {
      closeLists();
      output.push(`<blockquote>${inline(line.replace(/^> /, ""))}</blockquote>`);
      continue;
    }

    if (!line.trim()) {
      closeLists();
      continue;
    }

    closeLists();
    output.push(`<p>${inline(line)}</p>`);
  }

  closeLists();
  return output.join("\n");
}

function IconBase({
  className,
  children,
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function MenuIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M4 7.5h16" />
      <path d="M4 12h16" />
      <path d="M4 16.5h10" />
    </IconBase>
  );
}

function PlusIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </IconBase>
  );
}

function SearchIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </IconBase>
  );
}

function SunIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2" />
      <path d="M12 19.3v2.2" />
      <path d="m4.95 4.95 1.55 1.55" />
      <path d="m17.5 17.5 1.55 1.55" />
      <path d="M2.5 12h2.2" />
      <path d="M19.3 12h2.2" />
      <path d="m4.95 19.05 1.55-1.55" />
      <path d="m17.5 6.5 1.55-1.55" />
    </IconBase>
  );
}

function MoonIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M20 14.25A7.75 7.75 0 1 1 9.75 4 6.5 6.5 0 0 0 20 14.25Z" />
    </IconBase>
  );
}

function SendIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M20.5 3.5 10 14" />
      <path d="m20.5 3.5-6.5 17-4-6.5-6.5-4 17-6.5Z" />
    </IconBase>
  );
}

function RefreshIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M20 6v5h-5" />
      <path d="M4 18v-5h5" />
      <path d="M19 11a7 7 0 0 0-12-4" />
      <path d="M5 13a7 7 0 0 0 12 4" />
    </IconBase>
  );
}

function DepthIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M5 7.5h14" />
      <path d="M7 12h10" />
      <path d="M9 16.5h6" />
      <path d="M18.5 5.5 20 7l-1.5 1.5" />
    </IconBase>
  );
}

function QuestionIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M9.25 9.25a2.75 2.75 0 1 1 4.6 2.04c-.7.63-1.6 1.3-1.6 2.46" />
      <path d="M12 17.2h.01" />
      <circle cx="12" cy="12" r="8.5" />
    </IconBase>
  );
}

function BridgeIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M7 8.5a2.5 2.5 0 1 1 0 5" />
      <path d="M17 8.5a2.5 2.5 0 1 1 0 5" />
      <path d="M9.5 11h5" />
      <path d="M6 18h12" />
      <path d="M8 18v-3.5" />
      <path d="M16 18v-3.5" />
    </IconBase>
  );
}

function NeuronIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="7" cy="7" r="2" />
      <circle cx="17" cy="7" r="2" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="17" cy="17" r="2" />
      <circle cx="12" cy="12" r="2.1" />
      <path d="M8.5 8.5 10.5 10.5" />
      <path d="M15.5 8.5 13.5 10.5" />
      <path d="M8.5 15.5 10.5 13.5" />
      <path d="M15.5 15.5 13.5 13.5" />
    </IconBase>
  );
}

function AttachmentIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M8.5 12.5 15 6a3 3 0 1 1 4.24 4.24l-8.48 8.48a5 5 0 0 1-7.07-7.08l8.48-8.48" />
    </IconBase>
  );
}

function SettingsIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="12" cy="12" r="3.25" />
      <path d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a1.9 1.9 0 1 1-2.68 2.68l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.92V20a1.9 1.9 0 1 1-3.8 0v-.18a1 1 0 0 0-.65-.93 1 1 0 0 0-1.1.2l-.12.1a1.9 1.9 0 1 1-2.68-2.68l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.92-.6H4a1.9 1.9 0 1 1 0-3.8h.18a1 1 0 0 0 .93-.65 1 1 0 0 0-.2-1.1l-.1-.12A1.9 1.9 0 1 1 7.5 4.1l.1.1a1 1 0 0 0 1.1.2 1 1 0 0 0 .6-.92V4a1.9 1.9 0 1 1 3.8 0v.18a1 1 0 0 0 .65.93 1 1 0 0 0 1.1-.2l.12-.1a1.9 1.9 0 1 1 2.68 2.68l-.1.1a1 1 0 0 0-.2 1.1 1 1 0 0 0 .92.6H20a1.9 1.9 0 1 1 0 3.8h-.18a1 1 0 0 0-.93.65" />
    </IconBase>
  );
}

function CopyIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <rect x="9" y="9" width="10" height="10" rx="2" />
      <path d="M7 15H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v1" />
    </IconBase>
  );
}

function EditIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="m4 20 4.5-1 9.3-9.3a2.1 2.1 0 1 0-3-3L5.5 16 4 20Z" />
      <path d="m13.8 6.7 3 3" />
    </IconBase>
  );
}

function ThumbUpIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M8.5 10.5 11 4a2 2 0 0 1 4 0v3h2.8a2 2 0 0 1 2 2.34l-1.1 6.5A2 2 0 0 1 16.7 17H8.5" />
      <path d="M4.5 10.5h4v6.5h-4a1 1 0 0 1-1-1v-4.5a1 1 0 0 1 1-1Z" />
    </IconBase>
  );
}

function ThumbDownIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="m15.5 13.5-2.5 6.5a2 2 0 0 1-4 0v-3H6.2a2 2 0 0 1-2-2.34l1.1-6.5A2 2 0 0 1 7.3 7h8.2" />
      <path d="M19.5 7h-4v6.5h4a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1Z" />
    </IconBase>
  );
}

function ProfileIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="12" cy="8.2" r="3.2" />
      <path d="M5 19a7 7 0 0 1 14 0" />
    </IconBase>
  );
}

function GlobeIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.8 9h16.4" />
      <path d="M3.8 15h16.4" />
      <path d="M12 3.5a13.5 13.5 0 0 1 0 17" />
      <path d="M12 3.5a13.5 13.5 0 0 0 0 17" />
    </IconBase>
  );
}

const LEVEL_CONFIG: Record<Level, { label: string; marker: string; color: string }> = {
  beginner: { label: "Beginner", marker: "I", color: "#79c39c" },
  intermediate: { label: "Intermediate", marker: "II", color: "#d9a66b" },
  advanced: { label: "Advanced", marker: "III", color: "#ef8c88" },
};

const LEARNER_CONFIG: Record<
  LearnerType,
  { label: string; desc: string }
> = {
  visual: { label: "Visual", desc: "Patterns, diagrams, and mental pictures" },
  auditory: { label: "Auditory", desc: "Story-led explanations and spoken rhythm" },
  reading: { label: "Read / Write", desc: "Clear text structure and crisp definitions" },
  kinesthetic: { label: "Kinesthetic", desc: "Examples grounded in action and use" },
  balanced: { label: "Balanced", desc: "A blended style that keeps variety high" },
};

const SUGGESTIONS = [
  "How does photosynthesis work?",
  "What is machine learning?",
  "Explain Newton's three laws",
  "How does the human heart work?",
  "What is compound interest?",
  "Explain DNA replication",
  "How does the internet work?",
  "What is quantum entanglement?",
  "How does memory work in the brain?",
  "What is blockchain?",
];

function ScoreCircle({ score, total }: { score: number; total: number }) {
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const tone =
    pct >= 80 ? "var(--success)" : pct >= 50 ? "var(--accent)" : "var(--danger)";
  const style: CSSProperties = {
    ["--score-angle" as string]: `${pct * 3.6}deg`,
    ["--score-color" as string]: tone,
  };

  return (
    <div className={styles.scoreWrap}>
      <div className={styles.scoreOuter} style={style}>
        <div className={styles.scoreInner}>
          <span className={styles.scoreValue}>{pct}%</span>
        </div>
      </div>
      <p className={styles.scoreCaption}>
        {score} / {total} correct
      </p>
    </div>
  );
}

export default function Home() {
  const [draft, setDraft] = useState("");
  const [activeTopic, setActiveTopic] = useState("");
  const [level, setLevel] = useState<Level>("beginner");
  const [learnerType, setLearnerType] = useState<LearnerType>("balanced");
  const [phase, setPhase] = useState<Phase>("idle");
  const [data, setData] = useState<LearningData | null>(null);
  const [error, setError] = useState("");
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswer[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [theme, setTheme] = useState<Theme>("dark");
  const [showPreferences, setShowPreferences] = useState(false);
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const [deepModeEnabled, setDeepModeEnabled] = useState(false);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [copiedResponse, setCopiedResponse] = useState(false);
  const [attachment, setAttachment] = useState<UploadedAttachment | null>(null);
  const [activeAttachment, setActiveAttachment] = useState<UploadedAttachment | null>(null);
  const [notes, setNotes] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [notesOpen, setNotesOpen] = useState(false);

  const contentRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const syncSidebar = (matches: boolean) => {
      setSidebarOpen(!matches);
    };

    syncSidebar(media.matches);

    const handleMediaChange = (event: MediaQueryListEvent) => {
      syncSidebar(event.matches);
    };

    media.addEventListener("change", handleMediaChange);

    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
    } else if (window.matchMedia("(prefers-color-scheme: light)").matches) {
      setTheme("light");
    }

    return () => {
      media.removeEventListener("change", handleMediaChange);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 224)}px`;
    textarea.style.overflowY = textarea.scrollHeight > 224 ? "auto" : "hidden";
  }, [draft]);

  useEffect(() => {
    if (!data) return;
    if (phase !== "explained" && phase !== "quiz" && phase !== "result") return;

    const timer = window.setTimeout(() => {
      contentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 140);

    return () => window.clearTimeout(timer);
  }, [phase, currentQ, data]);

  function focusComposer() {
    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  }

  function openSidebarToSearch() {
    setShowPreferences(false);
    setSidebarOpen(true);
    window.setTimeout(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    }, 160);
  }

  function openSidebarToSettings() {
    setShowPreferences(true);
    setSidebarOpen(true);
  }

  function openSidebarToProfile() {
    setShowPreferences(false);
    setSidebarOpen(true);
  }

  function startFresh(nextDraft = "") {
    setDraft(nextDraft);
    setActiveTopic("");
    setData(null);
    setError("");
    setPhase("idle");
    setQuizAnswers([]);
    setCurrentQ(0);
    setFeedback(null);
    setCopiedResponse(false);
    setAttachment(null);
    setActiveAttachment(null);
    focusComposer();
  }

  const filteredHistory = history.filter((item) =>
    item.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  function handleAttachClick() {
    fileInputRef.current?.click();
  }

  function clearAttachment() {
    setAttachment(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setError("");

    if (!canAnalyzeAttachment(file)) {
      clearAttachment();
      setError(
        "That file type can't be analyzed yet. Try text, markdown, JSON, CSV, HTML, or code files.",
      );
      return;
    }

    if (file.size > MAX_ATTACHMENT_BYTES) {
      clearAttachment();
      setError("Please attach a text-based file smaller than 250 KB for analysis.");
      return;
    }

    try {
      const rawText = await file.text();
      const normalized = rawText.replace(/\u0000/g, "").trim();

      if (!normalized) {
        clearAttachment();
        setError("That attachment is empty.");
        return;
      }

      const truncated = normalized.length > MAX_ATTACHMENT_CHARS;

      setAttachment({
        name: file.name,
        type: file.type || "text/plain",
        content: truncated ? normalized.slice(0, MAX_ATTACHMENT_CHARS) : normalized,
        truncated,
      });

      focusComposer();
    } catch {
      clearAttachment();
      setError(
        "I couldn't read that attachment. Try a plain-text, markdown, JSON, CSV, HTML, or code file.",
      );
    }
  }

  async function callAPI(
    topicText: string,
    mode: LessonMode,
    nextAttachment?: UploadedAttachment | null,
  ) {
    setPhase("loading");
    setError("");
    setActiveTopic(topicText);
    setFeedback(null);
    setCopiedResponse(false);

    try {
      const response = await fetch("/api/learn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topicText,
          level,
          learnerType,
          mode,
          attachment: nextAttachment
            ? {
                name: nextAttachment.name,
                type: nextAttachment.type,
                content: nextAttachment.content,
                truncated: nextAttachment.truncated,
              }
            : undefined,
        }),
      });

      const json = await response.json();

      if (!json.success) {
        throw new Error(json.error || "Unable to generate a lesson right now.");
      }

      setData(json.data);
      setPhase("explained");

      if (mode === "explain" && topicText) {
        setHistory((prev) =>
          [topicText, ...prev.filter((item) => item !== topicText)].slice(0, 8),
        );
      }
    } catch (caughtError: unknown) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong while generating the lesson.",
      );
      setPhase("idle");
    }
  }

  function handleExplain() {
    const nextAttachment = attachment;
    const nextTopic =
      draft.trim() || (nextAttachment ? `Analyze the attached file "${nextAttachment.name}"` : "");

    if (!nextTopic || phase === "loading") return;

    setQuizAnswers([]);
    setCurrentQ(0);
    setDraft("");
    setActiveAttachment(nextAttachment ?? null);
    setAttachment(null);
    void callAPI(nextTopic, deepModeEnabled ? "deeper" : "explain", nextAttachment);
  }

  function handleDraftKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      handleExplain();
    }
  }

  function handleAnswer(selected: number) {
    const question = data?.quiz?.[currentQ];
    if (!question) return;

    const correct = selected === question.correct;
    const nextAnswers = [
      ...quizAnswers,
      { questionId: question.id, selected, correct },
    ];

    setQuizAnswers(nextAnswers);

    window.setTimeout(() => {
      if (currentQ + 1 >= (data?.quiz?.length || 0)) {
        setPhase("result");
      } else {
        setCurrentQ(currentQ + 1);
      }
    }, 850);
  }

  async function handleCopyResponse() {
    if (!data) return;

    const payload = [
      data.explanation,
      data.checkQuestion ? `Self-check\n${data.checkQuestion}` : "",
      data.analogy ? `Analogy\n${data.analogy}` : "",
      data.brainfact ? `Learning insight\n${data.brainfact}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    try {
      await navigator.clipboard.writeText(payload);
      setCopiedResponse(true);
      window.setTimeout(() => setCopiedResponse(false), 1800);
    } catch {
      setCopiedResponse(false);
    }
  }

  function handleEditPrompt() {
    if (!activeTopic) return;
    const nextAttachment = activeAttachment;
    startFresh(activeTopic);
    setAttachment(nextAttachment);
  }

  const currentLevel = LEVEL_CONFIG[level];
  const currentLearner = LEARNER_CONFIG[learnerType];
  const showLesson = Boolean(data) &&
    (phase === "explained" || phase === "quiz" || phase === "result");
  const score = quizAnswers.filter((answer) => answer.correct).length;
  const totalQ = data?.quiz?.length || 0;
  const quizItem = data?.quiz?.[currentQ];
  const answeredCurrent = quizItem
    ? quizAnswers.find((answer) => answer.questionId === quizItem.id)
    : undefined;
  const resultHeading =
    totalQ > 0 && score === totalQ
      ? "Perfect recall"
      : totalQ > 0 && score >= totalQ * 0.75
        ? "Strong work"
        : "Keep building";
  const resultCopy =
    totalQ > 0 && score === totalQ
      ? "You held onto the key ideas cleanly. The next step is stretching into adjacent topics while the lesson is still fresh."
      : totalQ > 0 && score >= totalQ * 0.75
        ? "The core concepts are landing. One more pass on the weaker edges will make the whole topic feel effortless."
        : "A calmer second pass will help the structure lock in. The goal is steady progress, not speed.";

  return (
    <div
      className={cx(
        styles.shell,
        sidebarOpen ? styles.shellSidebarOpen : styles.shellSidebarClosed,
      )}
    >
      <button
        type="button"
        aria-label="Close sidebar"
        className={cx(
          styles.backdrop,
          sidebarOpen && styles.backdropVisible,
        )}
        onClick={() => setSidebarOpen(false)}
      />

      <aside
        className={cx(
          styles.sidebar,
          sidebarOpen ? styles.sidebarOpen : cx(styles.sidebarClosed, styles.sidebarCollapsed),
        )}
      >
        <div className={styles.sidebarInner}>
          {sidebarOpen ? (
            <>
              <div className={styles.brandHeader}>
                <div className={styles.brandIdentity}>
                  <div className={styles.brandThumb}>
                    <Image
                      src="/logo.png"
                      alt="Neuromind logo"
                      width={1024}
                      height={1024}
                      priority
                      sizes="96px"
                      className={styles.brandImage}
                    />
                  </div>
                  <div className={styles.brandText}>
                    <div className={styles.brandName}>Neuromind</div>
                    <p className={styles.brandSubcopy}>AI learning companion</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.sidebarToggleButton}
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                >
                  <MenuIcon className={styles.buttonIcon} />
                </button>
              </div>

              <div className={styles.searchWrap}>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search chats"
                  className={styles.searchField}
                />
              </div>

              <button
                type="button"
                className={styles.newTopicButton}
                onClick={() => startFresh()}
              >
                <PlusIcon className={styles.buttonIcon} />
                <span>New chat</span>
              </button>

              {showPreferences && (
                <div className={styles.preferencesPanel}>
                  <section className={styles.section}>
                    <p className={styles.sectionLabel}>Learning level</p>
                    <div className={styles.optionStack}>
                      {(Object.keys(LEVEL_CONFIG) as Level[]).map((item) => {
                        const option = LEVEL_CONFIG[item];
                        return (
                          <button
                            key={item}
                            type="button"
                            className={cx(
                              styles.optionButton,
                              level === item && styles.optionButtonActive,
                            )}
                            onClick={() => setLevel(item)}
                          >
                            <span className={styles.optionMarker}>{option.marker}</span>
                            <span className={styles.optionText}>
                              <span className={styles.optionName}>{option.label}</span>
                              <span className={styles.optionDescription}>
                                {item === "beginner"
                                  ? "Foundations, context, and clean language"
                                  : item === "intermediate"
                                    ? "A balance of clarity and detail"
                                    : "Edge cases, nuance, and expert framing"}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className={styles.section}>
                    <p className={styles.sectionLabel}>Learning style</p>
                    <div className={styles.optionStack}>
                      {(Object.entries(LEARNER_CONFIG) as [
                        LearnerType,
                        (typeof LEARNER_CONFIG)[LearnerType],
                      ][]).map(([key, option]) => (
                        <button
                          key={key}
                          type="button"
                          className={cx(
                            styles.optionButton,
                            learnerType === key && styles.optionButtonActive,
                          )}
                          onClick={() => setLearnerType(key)}
                        >
                          <span className={styles.optionMarker}>
                            {option.label.slice(0, 1)}
                          </span>
                          <span className={styles.optionText}>
                            <span className={styles.optionName}>{option.label}</span>
                            <span className={styles.optionDescription}>{option.desc}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                </div>
              )}

              <section className={cx(styles.section, styles.historySection)}>
                <p className={styles.sectionLabel}>Conversations</p>
                {filteredHistory.length > 0 ? (
                  <div className={styles.historyList}>
                    {filteredHistory.map((item, index) => (
                      <button
                        key={item}
                        type="button"
                        className={styles.historyButton}
                        onClick={() => startFresh(item)}
                      >
                        <span className={styles.historyIndex}>
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className={styles.historyText}>{item}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className={styles.emptyHistory}>
                    {history.length > 0
                      ? "No matching chats found."
                      : "Your recent lesson prompts will appear here."}
                  </div>
                )}
              </section>

              <div className={styles.sidebarFooter}>
                <div className={styles.sidebarActionRow}>
                  <button
                    type="button"
                    className={styles.sidebarActionButton}
                    onClick={() => setShowPreferences((prev) => !prev)}
                  >
                    <SettingsIcon className={styles.buttonIcon} />
                    <span>{showPreferences ? "Hide settings" : "Settings"}</span>
                  </button>
                  <button
                    type="button"
                    className={styles.sidebarProfileButton}
                    aria-label="Profile"
                  >
                    <ProfileIcon className={styles.buttonIcon} />
                  </button>
                </div>
                <div className={styles.sidebarStatus}>
                  <span className={styles.footerDot} />
                  <span>Groq ready</span>
                </div>
              </div>
            </>
          ) : (
            <div className={styles.collapsedRail}>
              <div className={styles.collapsedRailTop}>
                <button
                  type="button"
                  className={styles.collapsedIconButton}
                  onClick={() => setSidebarOpen(true)}
                  title="Open sidebar"
                  aria-label="Open sidebar"
                >
                  <MenuIcon className={styles.collapsedIcon} />
                </button>
                <button
                  type="button"
                  className={styles.collapsedIconButton}
                  onClick={openSidebarToSearch}
                  title="Search chats"
                  aria-label="Search chats"
                >
                  <SearchIcon className={styles.collapsedIcon} />
                </button>
                <button
                  type="button"
                  className={styles.collapsedIconButton}
                  onClick={() => startFresh()}
                  title="New chat"
                  aria-label="New chat"
                >
                  <PlusIcon className={styles.collapsedIcon} />
                </button>
              </div>

              <div className={styles.collapsedRailBottom}>
                <button
                  type="button"
                  className={cx(
                    styles.collapsedIconButton,
                    showPreferences && styles.collapsedIconButtonActive,
                  )}
                  onClick={openSidebarToSettings}
                  title="Settings"
                  aria-label="Settings"
                >
                  <SettingsIcon className={styles.collapsedIcon} />
                </button>
                <button
                  type="button"
                  className={styles.collapsedIconButton}
                  onClick={openSidebarToProfile}
                  title="Profile"
                  aria-label="Profile"
                >
                  <ProfileIcon className={styles.collapsedIcon} />
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      <main className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={cx(styles.iconButton, styles.mobileSidebarButton)}
              aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
              onClick={() => setSidebarOpen((prev) => !prev)}
            >
              <MenuIcon className={styles.icon} />
            </button>

            <div className={styles.topbarMeta}>
              <span className={styles.eyebrow}>
                {showLesson ? "Neuromind conversation" : "Neuromind learning workspace"}
              </span>
              <h1 className={styles.topbarTitle}>
                {activeTopic || "Neuromind learning workspace"}
              </h1>
            </div>
          </div>

          <div className={styles.topbarRight}>
            <button
              type="button"
              className={styles.themeButton}
              onClick={() => setNotesOpen((prev) => !prev)}
            >
              <EditIcon className={styles.icon} />
              <span className={styles.themeLabel}>Notes</span>
            </button>
            <button
              type="button"
              className={styles.themeButton}
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
            >
              {theme === "dark" ? (
                <SunIcon className={styles.icon} />
              ) : (
                <MoonIcon className={styles.icon} />
              )}
              <span className={styles.themeLabel}>
                {theme === "dark" ? "Dark" : "Light"}
              </span>
            </button>
          </div>
        </header>

        <div className={styles.body}>
          <div className={cx(styles.notesOverlay, notesOpen && styles.notesOverlayVisible)}
            onClick={() => setNotesOpen(false)}
          />
          <div className={styles.bodyInner}>
            <div className={styles.contentGrid}>
              <section className={styles.lessonColumn}>
                <div className={styles.thread}>
                  {phase === "idle" && !activeTopic && (
                <div className={cx(styles.messageRow, styles.assistantRow)}>
                  <div className={styles.welcomeCard}>
                    <span className={styles.messageLabel}>Neuromind</span>
                    <h2 className={styles.welcomeTitle}>
                      How can I help you learn today?
                    </h2>
                    <p className={styles.welcomeCopy}>
                      I can explain a topic clearly, go deeper when you want more
                      nuance, or turn the lesson into a quick knowledge check.
                    </p>

                    <div className={styles.suggestionWrap}>
                      {SUGGESTIONS.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          className={styles.suggestionButton}
                          onClick={() => startFresh(suggestion)}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTopic && (
                <div className={cx(styles.messageRow, styles.userRow)}>
                  <div className={styles.userBubble}>
                    <div className={styles.userBubbleHeader}>
                      <span className={styles.messageLabel}>You</span>
                      <button
                        type="button"
                        className={styles.inlineMessageButton}
                        onClick={handleEditPrompt}
                      >
                        <EditIcon className={styles.buttonIcon} />
                        <span>Edit</span>
                      </button>
                    </div>
                    {activeAttachment && (
                      <div className={styles.userAttachment}>
                        <AttachmentIcon className={styles.buttonIcon} />
                        <span>{activeAttachment.name}</span>
                      </div>
                    )}
                    <p className={styles.userBubbleCopy}>{activeTopic}</p>
                  </div>
                </div>
              )}

              {phase === "loading" && (
                <div className={cx(styles.messageRow, styles.assistantRow)}>
                  <div className={styles.loadingBubble}>
                    <div className={styles.typingDots}>
                      <span className={styles.typingDot} />
                      <span className={styles.typingDot} />
                      <span className={styles.typingDot} />
                    </div>
                    <p className={styles.loadingTitle}>Thinking through it...</p>
                    <p className={styles.loadingText}>
                      Building a response for {activeTopic}.
                    </p>
                  </div>
                </div>
              )}

              {showLesson && data && (
                <>
                  <div ref={contentRef} className={cx(styles.messageRow, styles.assistantRow)}>
                    <div className={styles.assistantCluster}>
                      <article className={styles.assistantBubble}>
                        <div className={styles.assistantBubbleHeader}>
                          <div>
                            <span className={styles.messageLabel}>Neuromind</span>
                            <h3 className={styles.messageTitle}>
                              Here’s a clearer breakdown.
                            </h3>
                          </div>
                          <div className={styles.responseMeta}>
                            <span>{currentLevel.label}</span>
                            <span>{currentLearner.label}</span>
                          </div>
                        </div>

                        <div className={styles.cardBody}>
                          <div
                            className="prose-rich"
                            dangerouslySetInnerHTML={{
                              __html: parseMarkdown(data.explanation || ""),
                            }}
                          />
                        </div>
                      </article>

                      <div className={styles.responseToolbar}>
                        <button
                          type="button"
                          className={cx(
                            styles.responseButton,
                            feedback === "up" && styles.responseButtonActive,
                          )}
                          onClick={() => setFeedback("up")}
                        >
                          <ThumbUpIcon className={styles.buttonIcon} />
                          <span>Helpful</span>
                        </button>
                        <button
                          type="button"
                          className={cx(
                            styles.responseButton,
                            feedback === "down" && styles.responseButtonActive,
                          )}
                          onClick={() => setFeedback("down")}
                        >
                          <ThumbDownIcon className={styles.buttonIcon} />
                          <span>Needs work</span>
                        </button>
                        <button
                          type="button"
                          className={styles.responseButton}
                          onClick={handleCopyResponse}
                        >
                          <CopyIcon className={styles.buttonIcon} />
                          <span>{copiedResponse ? "Copied" : "Copy"}</span>
                        </button>
                        <button
                          type="button"
                          className={styles.responseButton}
                          onClick={() =>
                            activeTopic &&
                            void callAPI(
                              activeTopic,
                              deepModeEnabled ? "deeper" : "reteach",
                              activeAttachment,
                            )}
                        >
                          <RefreshIcon className={styles.buttonIcon} />
                          <span>Retry</span>
                        </button>
                        {phase === "explained" && (
                          <button
                            type="button"
                            className={styles.responseButton}
                            onClick={() => {
                              setCurrentQ(0);
                              setQuizAnswers([]);
                              setPhase("quiz");
                            }}
                          >
                            <QuestionIcon className={styles.buttonIcon} />
                            <span>Quiz me</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {data.checkQuestion && (
                    <div className={cx(styles.messageRow, styles.assistantRow)}>
                      <div className={styles.supportBubble}>
                        <div className={styles.supportHeader}>
                          <QuestionIcon className={styles.buttonIcon} />
                          <span>Self-check</span>
                        </div>
                        <p className={styles.supportCopy}>{data.checkQuestion}</p>
                      </div>
                    </div>
                  )}

                  {data.analogy && (
                    <div className={cx(styles.messageRow, styles.assistantRow)}>
                      <div className={styles.supportBubble}>
                        <div className={styles.supportHeader}>
                          <BridgeIcon className={styles.buttonIcon} />
                          <span>Analogy</span>
                        </div>
                        <p className={styles.supportCopy}>{data.analogy}</p>
                      </div>
                    </div>
                  )}

                  {data.brainfact && (
                    <div className={cx(styles.messageRow, styles.assistantRow)}>
                      <div className={styles.supportBubble}>
                        <div className={styles.supportHeader}>
                          <NeuronIcon className={styles.buttonIcon} />
                          <span>Learning insight</span>
                        </div>
                        <p className={styles.supportCopy}>{data.brainfact}</p>
                      </div>
                    </div>
                  )}

                  {phase === "quiz" && quizItem && (
                    <div className={cx(styles.messageRow, styles.assistantRow)}>
                      <article className={styles.assistantBubble}>
                        <div className={styles.assistantBubbleHeader}>
                          <div>
                            <span className={styles.messageLabel}>Knowledge check</span>
                            <h3 className={styles.messageTitle}>
                              Question {currentQ + 1} of {totalQ}
                            </h3>
                          </div>
                        </div>

                        <div className={cx(styles.cardBody, styles.quizCardBody)}>
                          <div className={styles.progressTrack}>
                            {data.quiz?.map((_, index) => (
                              <span
                                key={index}
                                className={cx(
                                  styles.progressPill,
                                  index <= currentQ && styles.progressPillActive,
                                )}
                              />
                            ))}
                          </div>

                          <p className={styles.quizQuestion}>{quizItem.question}</p>

                          <div className={styles.quizOptions}>
                            {quizItem.options.map((option, index) => (
                              <button
                                key={option}
                                type="button"
                                disabled={Boolean(answeredCurrent)}
                                onClick={() => handleAnswer(index)}
                                className={cx(
                                  styles.quizOption,
                                  answeredCurrent &&
                                    index === quizItem.correct &&
                                    styles.quizOptionCorrect,
                                  answeredCurrent &&
                                    index === answeredCurrent.selected &&
                                    !answeredCurrent.correct &&
                                    styles.quizOptionWrong,
                                )}
                              >
                                <span className={styles.optionLetter}>
                                  {String.fromCharCode(65 + index)}.
                                </span>
                                <span>{option}</span>
                              </button>
                            ))}
                          </div>

                          {answeredCurrent && (
                            <div className={styles.feedbackCard}>
                              {quizItem.explanation}
                            </div>
                          )}
                        </div>
                      </article>
                    </div>
                  )}

                  {phase === "result" && (
                    <div className={cx(styles.messageRow, styles.assistantRow)}>
                      <section className={styles.resultCard}>
                        <h3 className={styles.resultHeading}>{resultHeading}</h3>
                        <p className={styles.resultCopy}>{resultCopy}</p>
                        <ScoreCircle score={score} total={totalQ} />

                        {data.nextSteps && data.nextSteps.length > 0 && (
                          <div className={styles.nextSteps}>
                            {data.nextSteps.map((item) => (
                              <button
                                key={item}
                                type="button"
                                className={styles.nextStepButton}
                                onClick={() => startFresh(item)}
                              >
                                {item}
                              </button>
                            ))}
                          </div>
                        )}

                        <div className={styles.resultActions}>
                          <button
                            type="button"
                            className={styles.responseButton}
                            onClick={() => setPhase("explained")}
                          >
                            Back to lesson
                          </button>
                          <button
                            type="button"
                            className={cx(
                              styles.responseButton,
                              styles.responseButtonPrimary,
                            )}
                            onClick={() => startFresh()}
                          >
                            New chat
                          </button>
                        </div>
                      </section>
                    </div>
                  )}
                </>
              )}

              {error && (
                <div className={cx(styles.messageRow, styles.assistantRow)}>
                  <div className={styles.errorBubble}>{error}</div>
                </div>
              )}
            </div>
          </section>

          <aside className={cx(styles.notesPanel, notesOpen && styles.notesPanelOpen)}>
            <div className={styles.notesHeader}>
              <div className={styles.sideTitleRow}>
                <div className={styles.sideIcon}>
                  <EditIcon className={styles.icon} />
                </div>
                <div>
                  <h2 className={styles.sideHeading}>Quick notes</h2>
                  <p className={styles.sideText}>
                    Keep ideas, reminders, and attachments next to your chat.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className={styles.attachButton}
                onClick={handleAttachClick}
              >
                <AttachmentIcon className={styles.buttonIcon} />
              </button>
            </div>

            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Write notes here while you learn..."
              className={styles.noteField}
            />

            {attachment && (
              <div className={styles.attachedFile}>
                <AttachmentIcon className={styles.buttonIcon} />
                <span>{attachment.name}</span>
                {attachment.truncated && <span className={styles.attachmentMeta}>Trimmed</span>}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>

        <div className={styles.composerDock}>
          <div className={styles.composerShell}>
            <textarea
              ref={textareaRef}
              value={draft}
              rows={1}
              className={styles.composerField}
              placeholder="Ask a question or attach a text file to analyze..."
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleDraftKeyDown}
            />
            <input
              ref={fileInputRef}
              type="file"
              className={styles.hiddenFileInput}
              onChange={handleFileChange}
            />

            {attachment && (
              <div className={styles.composerAttachmentRow}>
                <div className={styles.attachedFile}>
                  <AttachmentIcon className={styles.buttonIcon} />
                  <span>{attachment.name}</span>
                  {attachment.truncated && (
                    <span className={styles.attachmentMeta}>First section attached</span>
                  )}
                </div>
                <button
                  type="button"
                  className={styles.attachmentClearButton}
                  onClick={clearAttachment}
                >
                  Remove
                </button>
              </div>
            )}

            <div className={styles.composerFooter}>
              <div className={styles.composerTools}>
                <button
                  type="button"
                  className={styles.attachButton}
                  onClick={handleAttachClick}
                  aria-label="Attach content to analyze"
                  title="Attach content to analyze"
                >
                  <AttachmentIcon className={styles.buttonIcon} />
                </button>
                <button
                  type="button"
                  className={cx(
                    styles.toolToggle,
                    webSearchEnabled && styles.toolToggleActive,
                  )}
                  onClick={() => setWebSearchEnabled((prev) => !prev)}
                >
                  <GlobeIcon className={styles.buttonIcon} />
                  <span>Web search</span>
                </button>
                <button
                  type="button"
                  className={cx(
                    styles.toolToggle,
                    deepModeEnabled && styles.toolToggleActive,
                  )}
                  onClick={() => setDeepModeEnabled((prev) => !prev)}
                >
                  <DepthIcon className={styles.buttonIcon} />
                  <span>Deep research</span>
                </button>
              </div>

              <div className={styles.composerActions}>
                <span className={styles.composerHint}>
                  Enter to send · Shift+Enter for a new line
                </span>
                <button
                  type="button"
                  className={styles.sendButton}
                  onClick={handleExplain}
                  disabled={(!draft.trim() && !attachment) || phase === "loading"}
                >
                  {phase === "loading" ? (
                    <>
                      <span className={styles.spinner} />
                    </>
                  ) : (
                    <SendIcon className={styles.buttonIcon} />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
