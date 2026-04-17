"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type QuizQuestion = {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
};

type QuizPayload = {
  topic: string;
  secondsPerQuestion: number;
  questions: QuizQuestion[];
};

type LeaderboardEntry = {
  name: string;
  score: number;
  total: number;
  topic: string;
  createdAt: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const LEADERBOARD_KEY = "ai_teacher_leaderboard_v1";

export default function HomePage() {
  const [playerName, setPlayerName] = useState("Играч");
  const [topic, setTopic] = useState("История на България");
  const [count, setCount] = useState(6);
  const [seconds, setSeconds] = useState(20);

  const [quiz, setQuiz] = useState<QuizPayload | null>(null);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  const [questionIndex, setQuestionIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Здравей! Аз съм AI teacher. Питай ме нещо по темата 😊"
    }
  ]);

  const currentQuestion = quiz?.questions[questionIndex] ?? null;

  useEffect(() => {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (raw) {
      try {
        setLeaderboard(JSON.parse(raw));
      } catch {
        setLeaderboard([]);
      }
    }
  }, []);

  useEffect(() => {
    if (!quiz || isFinished || !currentQuestion) return;
    if (timeLeft <= 0) {
      onAnswer(-1);
      return;
    }

    const id = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(id);
  }, [quiz, isFinished, timeLeft, currentQuestion]);

  const progress = useMemo(() => {
    if (!quiz) return 0;
    return ((questionIndex + 1) / quiz.questions.length) * 100;
  }, [questionIndex, quiz]);

  const generateQuiz = async () => {
    setLoadingQuiz(true);
    setQuizError(null);
    setIsFinished(false);
    setQuestionIndex(0);
    setScore(0);
    setSelectedIndex(null);

    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          numberOfQuestions: count,
          secondsPerQuestion: seconds
        })
      });

      const data = (await res.json()) as QuizPayload | { error: string };

      if (!res.ok || "error" in data) {
        throw new Error("error" in data ? data.error : "Неуспешно генериране на тест.");
      }

      setQuiz(data);
      setTimeLeft(data.secondsPerQuestion);
    } catch (error) {
      setQuizError(error instanceof Error ? error.message : "Неочаквана грешка.");
    } finally {
      setLoadingQuiz(false);
    }
  };

  const onAnswer = (index: number) => {
    if (!currentQuestion || selectedIndex !== null) return;

    setSelectedIndex(index);

    const isCorrect = index === currentQuestion.correctAnswerIndex;
    if (isCorrect) {
      const timeBonus = Math.max(1, Math.round((timeLeft / (quiz?.secondsPerQuestion ?? 20)) * 100));
      setScore((prev) => prev + 100 + timeBonus);
    }

    setTimeout(() => {
      const nextIndex = questionIndex + 1;

      if (quiz && nextIndex >= quiz.questions.length) {
        finishQuiz();
        return;
      }

      setQuestionIndex(nextIndex);
      setSelectedIndex(null);
      setTimeLeft(quiz?.secondsPerQuestion ?? 20);
    }, 1500);
  };

  const finishQuiz = () => {
    setIsFinished(true);

    if (!quiz) return;

    const entry: LeaderboardEntry = {
      name: playerName.trim() || "Играч",
      score,
      total: quiz.questions.length,
      topic: quiz.topic,
      createdAt: new Date().toISOString()
    };

    const next = [...leaderboard, entry].sort((a, b) => b.score - a.score).slice(0, 10);
    setLeaderboard(next);
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(next));
  };

  const sendChat = async (e: FormEvent) => {
    e.preventDefault();
    const content = chatInput.trim();
    if (!content || chatLoading) return;

    const nextMessages: ChatMessage[] = [...chatMessages, { role: "user", content }];
    setChatMessages(nextMessages);
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages })
      });

      const data = (await res.json()) as { answer?: string; error?: string };
      if (!res.ok || !data.answer) {
        throw new Error(data.error ?? "Неуспешен отговор.");
      }

      setChatMessages((prev) => [...prev, { role: "assistant", content: data.answer! }]);
    } catch (error) {
      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `⚠️ ${error instanceof Error ? error.message : "Грешка при чата."}`
        }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <main className="mx-auto grid min-h-screen w-full max-w-7xl gap-6 p-4 md:grid-cols-[1.5fr_1fr] md:p-8">
      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-2xl backdrop-blur">
        <h1 className="text-3xl font-bold text-brand-300">AI Teacher + Kahoot Quiz</h1>
        <p className="mt-2 text-sm text-slate-300">Генерирай тест с AI, играй с таймер и качи резултата в класацията.</p>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <input
            className="rounded-xl border border-white/15 bg-slate-950 px-4 py-2"
            placeholder="Име"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
          />
          <input
            className="rounded-xl border border-white/15 bg-slate-950 px-4 py-2"
            placeholder="Тема (пример: география)"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
          <label className="flex items-center gap-3 rounded-xl border border-white/15 bg-slate-950 px-4 py-2">
            <span>Въпроси</span>
            <input
              className="w-16 rounded bg-slate-800 px-2 py-1"
              type="number"
              min={3}
              max={15}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
          </label>
          <label className="flex items-center gap-3 rounded-xl border border-white/15 bg-slate-950 px-4 py-2">
            <span>Сек./въпрос</span>
            <input
              className="w-16 rounded bg-slate-800 px-2 py-1"
              type="number"
              min={5}
              max={90}
              value={seconds}
              onChange={(e) => setSeconds(Number(e.target.value))}
            />
          </label>
        </div>

        <button
          onClick={generateQuiz}
          disabled={loadingQuiz}
          className="mt-4 rounded-xl bg-brand-500 px-5 py-3 font-semibold transition hover:bg-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loadingQuiz ? "Генериране..." : "Генерирай AI тест"}
        </button>

        {quizError && <p className="mt-3 text-sm text-red-400">{quizError}</p>}

        {quiz && !isFinished && currentQuestion && (
          <div className="mt-6 rounded-2xl border border-white/10 bg-slate-950/60 p-4">
            <div className="mb-3 flex items-center justify-between text-sm text-slate-300">
              <span>
                Въпрос {questionIndex + 1}/{quiz.questions.length}
              </span>
              <span className="rounded-lg bg-amber-500/20 px-3 py-1 font-semibold text-amber-300">⏱ {timeLeft}s</span>
            </div>

            <div className="h-2 overflow-hidden rounded bg-slate-800">
              <div className="h-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
            </div>

            <h2 className="mt-4 text-xl font-semibold">{currentQuestion.question}</h2>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {currentQuestion.options.map((option, idx) => {
                const isCorrect = idx === currentQuestion.correctAnswerIndex;
                const isSelected = idx === selectedIndex;

                let style = "border-white/20 hover:border-brand-300";
                if (selectedIndex !== null && isCorrect) style = "border-green-400 bg-green-500/15";
                if (selectedIndex !== null && isSelected && !isCorrect) style = "border-red-400 bg-red-500/15";

                return (
                  <button
                    key={`${option}-${idx}`}
                    disabled={selectedIndex !== null}
                    onClick={() => onAnswer(idx)}
                    className={`rounded-xl border p-3 text-left transition ${style}`}
                  >
                    <span className="font-medium">{option}</span>
                  </button>
                );
              })}
            </div>

            {selectedIndex !== null && (
              <p className="mt-3 text-sm text-slate-300">💡 {currentQuestion.explanation}</p>
            )}

            <p className="mt-3 text-sm text-brand-200">Точки: {score}</p>
          </div>
        )}

        {quiz && isFinished && (
          <div className="mt-6 rounded-2xl border border-green-400/40 bg-green-950/20 p-5">
            <h3 className="text-2xl font-bold text-green-300">Готово! 🎉</h3>
            <p className="mt-2">Краен резултат: {score} точки</p>
            <button onClick={generateQuiz} className="mt-4 rounded-xl bg-brand-500 px-4 py-2 font-semibold hover:bg-brand-400">
              Играй отново
            </button>
          </div>
        )}
      </section>

      <section className="grid gap-6">
        <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
          <h3 className="mb-3 text-xl font-semibold text-brand-200">🏆 Leaderboard</h3>
          <ol className="space-y-2 text-sm">
            {leaderboard.length === 0 && <li className="text-slate-400">Все още няма резултати.</li>}
            {leaderboard.map((entry, idx) => (
              <li key={`${entry.createdAt}-${idx}`} className="rounded-lg border border-white/10 bg-slate-950/60 p-2">
                <p className="font-medium">
                  #{idx + 1} {entry.name} — <span className="text-brand-300">{entry.score} pts</span>
                </p>
                <p className="text-xs text-slate-400">{entry.topic}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex h-[420px] flex-col rounded-2xl border border-white/10 bg-slate-900/70 p-4">
          <h3 className="mb-3 text-xl font-semibold text-brand-200">🤖 AI Teacher Chat</h3>
          <div className="mb-3 flex-1 space-y-2 overflow-auto rounded-xl bg-slate-950/50 p-3 text-sm">
            {chatMessages.map((m, idx) => (
              <div key={idx} className={m.role === "user" ? "text-right" : "text-left"}>
                <span
                  className={`inline-block max-w-[90%] rounded-xl px-3 py-2 ${
                    m.role === "user" ? "bg-brand-500/40" : "bg-slate-800"
                  }`}
                >
                  {m.content}
                </span>
              </div>
            ))}
          </div>
          <form onSubmit={sendChat} className="flex gap-2">
            <input
              className="flex-1 rounded-xl border border-white/15 bg-slate-950 px-3 py-2"
              placeholder="Напиши въпрос..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
            />
            <button
              type="submit"
              disabled={chatLoading}
              className="rounded-xl bg-brand-500 px-4 py-2 font-semibold hover:bg-brand-400 disabled:opacity-50"
            >
              {chatLoading ? "..." : "Изпрати"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
