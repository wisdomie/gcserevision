"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnswerInput } from "@/components/game/AnswerInput";
import { GameHud } from "@/components/game/GameHud";
import { NumberLineResult } from "@/components/game/NumberLineResult";
import { Timer } from "@/components/game/Timer";
import { Chip, PointsBurst, VerdictBanner } from "@/components/game/Verdict";
import { Diagram } from "@/components/math/Diagram";
import { MathInline, MathText } from "@/components/math/MathText";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { PublicQuestion } from "@/lib/engine/types";
import { playSound } from "@/lib/sound";
import type {
  SoloAnswerResult,
  SoloCurrentQuestion,
  SoloState,
  SoloSummary,
} from "@/lib/game/solo-types";

type View =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "question"; current: SoloCurrentQuestion }
  | { kind: "feedback"; current: SoloCurrentQuestion; answer: string; result: SoloAnswerResult }
  | { kind: "finished"; summary: SoloSummary };

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "Something went wrong. Please try again.");
  return body as T;
}

export function SoloGame({
  sessionId,
  onFinished,
  backHref = "/play/solo",
}: {
  sessionId: string;
  /** Show your own results instead of the solo results (the daily does this). */
  onFinished?: () => void;
  backHref?: string;
}) {
  const [state, setState] = useState<SoloState | null>(null);
  const [view, setView] = useState<View>({ kind: "loading" });
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    api<SoloState>(`/api/solo/${sessionId}`)
      .then((s) => {
        setState(s);
        if (s.summary) setView({ kind: "finished", summary: s.summary });
        else if (s.current) setView({ kind: "question", current: s.current });
        else setView({ kind: "error", message: "This session has no questions." });
      })
      .catch((e: Error) => setView({ kind: "error", message: e.message }));
  }, [sessionId]);

  useEffect(() => {
    if (view.kind === "feedback" || view.kind === "finished") headingRef.current?.focus();
  }, [view.kind]);

  // XP in the header comes from the server: refresh it once the session ends
  const router = useRouter();
  useEffect(() => {
    if (view.kind !== "finished") return;
    router.refresh();
    onFinished?.();
  }, [view.kind, router, onFinished]);

  async function submit(raw = answer) {
    if (view.kind !== "question" || !raw.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await api<SoloAnswerResult>("/api/solo/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          instanceId: view.current.question.instanceId,
          raw,
        }),
      });
      playSound(result.correct ? "correct" : result.points > 0 ? "partial" : "wrong");
      setState((s) => (s ? { ...s, score: result.score, answered: s.answered + 1 } : s));
      setAnswer(raw);
      setView({ kind: "feedback", current: view.current, answer: raw, result });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const next = () => {
    if (view.kind !== "feedback") return;
    setAnswer("");
    setError(null);
    if (view.result.next) setView({ kind: "question", current: view.result.next });
    else if (view.result.summary) {
      playSound("finish");
      setView({ kind: "finished", summary: view.result.summary });
    }
  };

  if (view.kind === "loading") return <p role="status">Loading your questions…</p>;
  if (view.kind === "error") {
    return (
      <div className="flex flex-col gap-4">
        <Alert>{view.message}</Alert>
        <ButtonLink href={backHref} variant="secondary">
          {backHref === "/play/solo" ? "Back to solo practice" : "Back to the hub"}
        </ButtonLink>
      </div>
    );
  }
  if (view.kind === "finished" && onFinished) return <p role="status">Loading your results…</p>;
  const playAgainHref =
    state && state.subject !== "maths" ? `/play/solo?subject=${state.subject}` : "/play/solo";
  if (view.kind === "finished")
    return <Results summary={view.summary} headingRef={headingRef} playAgainHref={playAgainHref} />;

  const { current } = view;
  const q = current.question;
  const total = state?.count ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <GameHud
        index={current.index}
        total={total}
        score={state?.score ?? 0}
        timer={
          state?.timed && view.kind === "question" ? (
            <Timer key={q.instanceId} seconds={state.secondsPerQuestion} />
          ) : undefined
        }
      />

      <Card variant="paper" className="flex flex-col gap-4" data-instance-id={q.instanceId}>
        <div className="text-muted flex flex-wrap gap-2 text-xs font-extrabold">
          <span className={pill}>{q.topicName}</span>
          <span className={pill}>
            {q.marks} mark{q.marks > 1 ? "s" : ""}
          </span>
          {/* Calculators only matter in maths */}
          {state?.subject === "maths" && (
            <span className={pill}>
              {q.calculator === "non-calc"
                ? "Non-calculator"
                : q.calculator === "calc"
                  ? "Calculator"
                  : "Calculator allowed"}
            </span>
          )}
        </div>

        <MathText text={q.promptMd} className="text-xl font-extrabold" />
        {q.diagram && <Diagram diagram={q.diagram} />}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          className="flex flex-col gap-4"
        >
          <AnswerInput
            inputType={q.inputType}
            options={q.options}
            line={q.line}
            value={view.kind === "feedback" ? view.answer : answer}
            onChange={setAnswer}
            onEnter={(raw) => void submit(raw)}
            disabled={view.kind === "feedback" || submitting}
          />
          {error && <Alert>{error}</Alert>}
          {view.kind === "question" && (
            <Button type="submit" disabled={!answer.trim() || submitting}>
              {submitting ? "Checking…" : "Check answer"}
            </Button>
          )}
        </form>
      </Card>

      {view.kind === "feedback" && (
        <Feedback
          question={q}
          answer={view.answer}
          result={view.result}
          headingRef={headingRef}
          onNext={next}
        />
      )}
    </div>
  );
}

const pill = "bg-background rounded-full px-2.5 py-1";

function Feedback({
  question,
  answer,
  result,
  headingRef,
  onNext,
}: {
  question: PublicQuestion;
  answer: string;
  result: SoloAnswerResult;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onNext: () => void;
}) {
  const kind = result.correct ? "correct" : result.points > 0 ? "partial" : "wrong";
  return (
    <section className="flex flex-col gap-4" aria-label="Answer feedback">
      <VerdictBanner kind={kind} headingRef={headingRef}>
        {kind === "correct"
          ? "Correct!"
          : kind === "wrong"
            ? "Not quite"
            : question.inputType === "estimate"
              ? "Close!"
              : "Partly right"}
      </VerdictBanner>
      <PointsBurst
        points={result.points}
        chips={
          <>
            {result.points === 0 && <Chip>No points this time</Chip>}
            {result.streak >= 3 && <Chip hot>🔥 {result.streak} in a row</Chip>}
          </>
        }
      />
      {result.feedback && (
        <p className="bg-foreground/10 rounded-2xl px-4 py-3 text-center font-bold">
          {result.feedback}
        </p>
      )}

      <Card variant="paper" className="motion-safe:animate-pop-in flex flex-col gap-3">
        {question.line && result.lineAnswer !== undefined && (
          <NumberLineResult line={question.line} answer={result.lineAnswer} mine={Number(answer)} />
        )}
        <h3 className="text-lg">Worked solution</h3>
        <ol className="flex flex-col gap-3">
          {result.solution.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="font-display bg-accent text-accent-foreground mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-black"
              >
                {i + 1}
              </span>
              <span className="text-lg font-semibold">
                <MathInline text={step} />
              </span>
            </li>
          ))}
        </ol>
        <p className="bg-background rounded-xl px-3 py-2 text-lg">
          <span className="font-extrabold">Answer: </span>
          <MathInline text={result.solution.final} />
        </p>
      </Card>

      <Button onClick={onNext} autoFocus>
        {result.next ? "Next question" : "See results"}
      </Button>
    </section>
  );
}

function Results({
  summary,
  headingRef,
  playAgainHref,
}: {
  summary: SoloSummary;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  playAgainHref: string;
}) {
  const message =
    summary.correct === summary.total
      ? "A perfect round. Brilliant work!"
      : summary.correct >= summary.total / 2
        ? "Nice work. Keep it up!"
        : "Every question you try helps. Have a look at the topics below.";
  return (
    <div className="flex flex-col gap-5">
      <div className="motion-safe:animate-pop-in flex flex-col items-center gap-1 text-center">
        <h1 ref={headingRef} tabIndex={-1} className="text-4xl focus:outline-none">
          Your results
        </h1>
        <p className="font-display text-accent text-6xl font-black italic tabular-nums">
          {summary.correct} / {summary.total}
        </p>
        <p className="text-muted font-bold">{message}</p>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-center">
        <div className="border-border bg-surface rounded-2xl border p-3">
          <dt className="text-muted text-sm font-bold">Points (XP)</dt>
          <dd className="font-display text-2xl font-black">{summary.score}</dd>
        </div>
        <div className="border-border bg-surface rounded-2xl border p-3">
          <dt className="text-muted text-sm font-bold">Best streak</dt>
          <dd className="font-display text-2xl font-black">{summary.bestStreak}</dd>
        </div>
      </dl>

      <Card>
        <h2 className="mb-2 text-lg">By topic</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-muted">
              <th scope="col" className="py-1 font-bold">
                Topic
              </th>
              <th scope="col" className="py-1 text-right font-bold">
                Correct
              </th>
            </tr>
          </thead>
          <tbody>
            {summary.topics.map((t) => (
              <tr key={t.topicName} className="border-border border-t">
                <td className="py-2 font-semibold">{t.topicName}</td>
                <td className="font-display py-2 text-right font-extrabold tabular-nums">
                  {t.correct} / {t.attempted}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <ButtonLink href={playAgainHref}>Play again</ButtonLink>
        <ButtonLink href="/play" variant="secondary">
          Back to the hub
        </ButtonLink>
      </div>
    </div>
  );
}
