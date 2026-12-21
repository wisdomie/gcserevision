"use client";

import { useEffect, useRef, useState } from "react";
import { AnswerInput } from "@/components/game/AnswerInput";
import { GameHud } from "@/components/game/GameHud";
import { NumberLineResult } from "@/components/game/NumberLineResult";
import { Timer } from "@/components/game/Timer";
import { VerdictBanner, type VerdictKind } from "@/components/game/Verdict";
import { Diagram } from "@/components/math/Diagram";
import { MathInline, MathText } from "@/components/math/MathText";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { PublicQuestion } from "@/lib/engine/types";
import { answerText } from "@/lib/game/answer-text";
import type { RoomPlayer, RoomReveal, RoomState } from "@/lib/game/room-types";
import { playSound } from "@/lib/sound";

// Each player gets a steady colour behind their avatar, picked from their id
const AVATAR_BG = ["#d12e4e", "#1f5bd8", "#f5a700", "#0b7d69", "#7444e0", "#c62f6b"];
function avatarColour(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_BG[h % AVATAR_BG.length];
}

function Avatar({
  avatar,
  id,
  size = "md",
}: {
  avatar: string | null;
  id: string;
  size?: "md" | "lg";
}) {
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: avatarColour(id) }}
      className={`flex shrink-0 items-center justify-center rounded-full ${size === "lg" ? "size-14 text-3xl" : "size-9 text-xl"}`}
    >
      {avatar ?? "🙂"}
    </span>
  );
}

const inThousands = (n: number) => n.toLocaleString("en-GB");

/** Both duellists' health, you on the left. `showHits` adds what the last question cost. */
function DuelHealth({ room, showHits = false }: { room: RoomState; showHits?: boolean }) {
  const { duel, players, me } = room;
  if (!duel) return null;
  const sides = [...players].sort((a, b) => Number(b.userId === me) - Number(a.userId === me));
  return (
    <ul aria-label="Health" className="grid grid-cols-2 gap-3">
      {sides.map((p, i) => {
        const health = p.health ?? duel.maxHealth;
        const share = health / duel.maxHealth;
        const hit = duel.lastHits[p.userId] ?? 0;
        const flip = i === 1;
        return (
          <li key={p.userId} className="flex min-w-0 flex-col gap-1.5">
            <span className={`flex items-center gap-2 ${flip ? "flex-row-reverse" : ""}`}>
              <Avatar avatar={p.avatar} id={p.userId} />
              <span className={`flex min-w-0 flex-col ${flip ? "text-right" : ""}`}>
                <span className="truncate text-sm font-extrabold">
                  {p.userId === me ? "You" : p.username}
                </span>
                <span className="font-display text-lg leading-none font-black tabular-nums">
                  <span className="sr-only">Health: </span>
                  {inThousands(health)}
                  {showHits && hit > 0 && (
                    <span className="text-danger ml-1.5 text-sm">
                      −{inThousands(hit)}
                      <span className="sr-only"> on this question</span>
                    </span>
                  )}
                </span>
              </span>
            </span>
            <span
              aria-hidden="true"
              // The bars drain towards the outside edges, like a fighting game
              className={`bg-foreground/15 flex h-4 overflow-hidden rounded-full ${flip ? "justify-end" : ""}`}
            >
              <span
                style={{ width: `${share * 100}%` }}
                className={`h-full rounded-full transition-[width] duration-700 ${share > 0.5 ? "bg-success" : share > 0.25 ? "bg-go" : "bg-danger"}`}
              />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Lobby
// ---------------------------------------------------------------------------

export function Lobby({
  room,
  busy,
  onStart,
  onLeave,
}: {
  room: RoomState;
  busy: boolean;
  onStart: () => void;
  onLeave: () => void;
}) {
  const duel = room.mode === "duel";
  const enough = room.players.length >= 2;
  return (
    <>
      <div className="flex flex-col items-center gap-3 text-center">
        <h1 className="text-3xl">{duel ? "Duel" : "Live room"}</h1>
        <div className="bg-go text-go-foreground edge flex w-full flex-col items-center gap-1 rounded-3xl px-4 py-5 [--edge-color:var(--go-edge)]">
          <p className="text-sm font-extrabold">Share this code with your friends:</p>
          <p
            className="font-display text-4xl font-black tracking-[0.15em] whitespace-nowrap min-[360px]:text-5xl sm:text-6xl sm:tracking-[0.2em]"
            aria-label={`Room code ${room.code.split("").join(" ")}`}
            data-testid="room-code"
          >
            {room.code}
          </p>
          <p className="text-sm font-bold">
            {room.questionCount} questions · {room.secondsPerQuestion} seconds each
          </p>
        </div>
      </div>

      <Card>
        <h2 className="mb-3 text-lg">
          Players ({room.players.length}/{room.maxPlayers})
        </h2>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-live="polite">
          {[...room.players]
            .sort((a, b) => Number(b.isHost) - Number(a.isHost))
            .map((p) => (
              <li
                key={p.userId}
                className="bg-background motion-safe:animate-pop-in flex min-h-12 items-center gap-2 rounded-2xl p-1.5 pr-3"
              >
                <Avatar avatar={p.avatar} id={p.userId} />
                <span className="min-w-0 truncate font-bold">{p.username}</span>
                {p.userId === room.me && <span className="text-muted text-sm">(you)</span>}
                {p.isHost && (
                  <span className="bg-go text-go-foreground ml-auto rounded-full px-2 py-0.5 text-xs font-black">
                    Host
                  </span>
                )}
              </li>
            ))}
        </ul>
      </Card>

      {duel ? (
        <div className="flex flex-col gap-2 text-center">
          <p role="status" className="text-muted">
            Waiting for an opponent. The duel starts as soon as they join.
          </p>
          <p className="text-muted text-sm font-semibold">
            You both start with {inThousands(room.duel?.maxHealth ?? 0)} health. After each question
            the lower scorer loses the points gap, and later questions hit harder. Run out and the
            duel is over.
          </p>
        </div>
      ) : room.isHost || !room.players.some((p) => p.isHost) ? (
        <Button onClick={onStart} disabled={busy || !enough}>
          {enough ? "Start the game" : "Waiting for players to join…"}
        </Button>
      ) : (
        <p role="status" className="text-muted text-center">
          Waiting for the host to start the game…
        </p>
      )}
      <Button variant="secondary" onClick={onLeave} disabled={busy}>
        Leave room
      </Button>
    </>
  );
}

// ---------------------------------------------------------------------------
// Question
// ---------------------------------------------------------------------------

export function QuestionView({
  room,
  question: q,
  offsetMs,
  busy,
  onAnswer,
}: {
  room: RoomState;
  question: PublicQuestion;
  offsetMs: number;
  busy: boolean;
  onAnswer: (instanceId: string, raw: string) => void;
}) {
  const [answer, setAnswer] = useState("");
  const [timeUp, setTimeUp] = useState(false);
  const locked = room.answered;
  const answeredCount = room.players.filter((p) => p.answered).length;

  useEffect(() => {
    if (!room.questionEndsAt) return;
    const wait = room.questionEndsAt - (Date.now() + offsetMs);
    const id = setTimeout(() => setTimeUp(true), Math.max(0, wait));
    return () => clearTimeout(id);
  }, [room.questionEndsAt, offsetMs]);

  const submit = (raw = answer) => {
    if (!raw.trim() || locked || busy || timeUp) return;
    onAnswer(q.instanceId, raw);
  };

  const myScore = room.players.find((p) => p.userId === room.me)?.score;

  return (
    <>
      <GameHud
        index={room.currentIndex}
        total={room.questionCount}
        score={myScore}
        timer={
          room.questionEndsAt ? (
            <Timer
              seconds={room.secondsPerQuestion}
              endsAt={room.questionEndsAt}
              offsetMs={offsetMs}
            />
          ) : undefined
        }
      />

      <DuelHealth room={room} />

      <Card variant="paper" className="flex flex-col gap-4" data-instance-id={q.instanceId}>
        <div className="text-muted flex flex-wrap gap-2 text-xs font-extrabold">
          <span className={paperPill}>{q.topicName}</span>
          <span className={paperPill}>
            {q.marks} mark{q.marks > 1 ? "s" : ""}
          </span>
          {room.duel && room.duel.multiplier > 1 && (
            <span className="bg-go text-go-foreground rounded-full px-2.5 py-1">
              ×{room.duel.multiplier} damage
            </span>
          )}
        </div>
        <MathText text={q.promptMd} className="text-xl font-extrabold" />
        {q.diagram && <Diagram diagram={q.diagram} />}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex flex-col gap-4"
        >
          <AnswerInput
            inputType={q.inputType}
            options={q.options}
            line={q.line}
            value={answer}
            onChange={setAnswer}
            onEnter={(raw) => submit(raw)}
            disabled={locked || busy || timeUp}
          />
          {locked ? (
            <p
              role="status"
              className="bg-background rounded-2xl px-4 py-3 text-center font-extrabold"
            >
              <span aria-hidden="true">🔒 </span>Answer locked in. Waiting for the others…
            </p>
          ) : timeUp ? (
            <p
              role="status"
              className="bg-background rounded-2xl px-4 py-3 text-center font-extrabold"
            >
              Time&apos;s up!
            </p>
          ) : (
            <Button type="submit" disabled={!answer.trim() || busy}>
              {busy ? "Sending…" : "Lock in answer"}
            </Button>
          )}
        </form>
      </Card>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm">
          Locked in: {answeredCount} of {room.players.length}
        </h2>
        <ul className="flex flex-wrap gap-2 text-sm font-bold">
          {room.players.map((p) => (
            <li
              key={p.userId}
              className={`flex items-center gap-1.5 rounded-full border-2 py-0.5 pr-3 pl-0.5 ${p.answered ? "border-go bg-go/15" : "border-border opacity-70"}`}
            >
              <Avatar avatar={p.avatar} id={p.userId} />
              {p.username}
              <span className="sr-only">{p.answered ? "has answered" : "is still thinking"}</span>
              {p.answered && <span aria-hidden="true">🔒</span>}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

const paperPill = "bg-background rounded-full px-2.5 py-1";

// ---------------------------------------------------------------------------
// Reveal and scoreboard
// ---------------------------------------------------------------------------

function Scoreboard({ players, me }: { players: RoomPlayer[]; me: string }) {
  return (
    <table className="w-full table-fixed text-left text-sm" aria-label="Scoreboard">
      <thead>
        <tr className="text-muted">
          <th scope="col" className="w-9 py-1 pl-2 font-bold">
            #
          </th>
          <th scope="col" className="py-1 font-bold">
            Player
          </th>
          <th scope="col" className="w-20 py-1 pr-2 text-right font-bold">
            Score
          </th>
        </tr>
      </thead>
      <tbody>
        {players.map((p) => (
          <tr
            key={p.userId}
            className={`border-border border-t ${p.userId === me ? "bg-go/15 font-extrabold" : "font-semibold"}`}
          >
            <td className="font-display py-2 pl-2 font-black tabular-nums">{p.rank}</td>
            <td className="py-2">
              <span className="flex items-center gap-2">
                <Avatar avatar={p.avatar} id={p.userId} />
                <span className="min-w-0 truncate">{p.username}</span>
                {p.userId === me && <span className="text-muted shrink-0">(you)</span>}
              </span>
            </td>
            <td className="font-display py-2 pr-2 text-right font-black tabular-nums">{p.score}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function RevealView({ room, reveal }: { room: RoomState; reveal: RoomReveal | null }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const mine = reveal?.results.find((r) => r.userId === room.me);
  useEffect(() => {
    headingRef.current?.focus();
  }, [reveal?.index]);

  const last = room.currentIndex + 1 >= room.questionCount || Boolean(room.duel?.over);
  const kind: VerdictKind =
    !reveal || !mine?.answered
      ? "none"
      : mine.correct
        ? "correct"
        : mine.points > 0
          ? "partial"
          : "wrong";
  return (
    <>
      <p className="font-display text-sm font-extrabold">
        Question {room.currentIndex + 1} of {room.questionCount}
      </p>
      <VerdictBanner kind={kind} headingRef={headingRef}>
        {!reveal
          ? "Time's up!"
          : !mine?.answered
            ? "No answer this time"
            : mine.correct
              ? `Correct! +${mine.points} points`
              : mine.points > 0
                ? `${room.question?.inputType === "estimate" ? "Close!" : "Partly right."} +${mine.points} points`
                : "Not quite"}
      </VerdictBanner>
      <DuelHealth room={room} showHits />
      <Card variant="paper" className="motion-safe:animate-pop-in flex flex-col gap-3">
        {room.question && (
          <>
            <MathText text={room.question.promptMd} className="text-lg font-bold" />
            {room.question.diagram && <Diagram diagram={room.question.diagram} />}
          </>
        )}
        {reveal && (
          <>
            {room.question?.line && reveal.lineAnswer !== undefined ? (
              <NumberLineResult
                line={room.question.line}
                answer={reveal.lineAnswer}
                mine={reveal.myAnswer === null ? null : Number(reveal.myAnswer)}
              />
            ) : reveal.myAnswer !== null ? (
              <p className="text-sm">
                <span className="text-muted font-bold">You answered: </span>
                {room.question?.options ? (
                  <MathInline text={answerText(room.question, reveal.myAnswer)} />
                ) : (
                  reveal.myAnswer
                )}
              </p>
            ) : null}
            <p className="bg-background rounded-xl px-3 py-2 text-lg">
              <span className="font-extrabold">Answer: </span>
              <MathInline text={reveal.solution.final} />
            </p>
            {reveal.solution.steps.length > 0 && (
              <details>
                <summary className="text-accent min-h-11 cursor-pointer content-center font-extrabold">
                  How to work it out
                </summary>
                <ol className="mt-2 list-decimal space-y-2 pl-5">
                  {reveal.solution.steps.map((step, i) => (
                    <li key={i}>
                      <MathInline text={step} />
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </>
        )}
      </Card>

      {reveal && (
        <Card>
          <h2 className="mb-2 text-lg">This question</h2>
          <ul className="flex flex-col gap-1 text-sm font-bold">
            {reveal.results.map((r) => (
              <li key={r.userId} className="flex min-h-11 items-center gap-2">
                <Avatar avatar={r.avatar} id={r.userId} />
                <span className="min-w-0 truncate">{r.username}</span>
                <span className="ml-auto shrink-0 whitespace-nowrap">
                  {!r.answered
                    ? "No answer"
                    : r.correct
                      ? "✅ Right"
                      : r.points
                        ? "🟡 Partly"
                        : "❌ Wrong"}
                </span>
                <span className="font-display w-16 text-right font-black tabular-nums">
                  +{r.points}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        {/* A duel is decided by health, shown above, so points would only confuse */}
        {!room.duel && (
          <>
            <h2 className="mb-2 text-lg">Scoreboard</h2>
            <Scoreboard players={room.players} me={room.me} />
          </>
        )}
        <p role="status" className={`text-muted text-sm font-bold ${room.duel ? "" : "mt-3"}`}>
          {room.duel?.over ? "Knockout! " : ""}
          {last ? "Final results coming up…" : "Next question coming up…"}
        </p>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------------
// Finished: podium
// ---------------------------------------------------------------------------

const MEDALS = ["🥇", "🥈", "🥉"];
// Podium blocks: colour, height and where each place stands (2nd, 1st, 3rd)
const PLACES = [
  { bg: "#f5a700", edge: "#b47a00", fg: "#1a1240", height: "h-32", order: "order-2" },
  { bg: "#1f5bd8", edge: "#153f9c", fg: "#ffffff", height: "h-24", order: "order-1" },
  { bg: "#d12e4e", edge: "#9e1f39", fg: "#ffffff", height: "h-16", order: "order-3" },
];

export function Finished({ room }: { room: RoomState }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  const top = room.players.filter((p) => p.rank <= 3);
  const winners = room.players.filter((p) => p.rank === 1);
  const iWon = winners.some((p) => p.userId === room.me);
  useEffect(() => {
    headingRef.current?.focus();
    playSound(iWon ? "win" : "finish");
  }, [iWon]);
  // A tie on points was settled on time when the top two have different ranks
  const [first, second] = room.players;
  const level = first && second && first.rank !== second.rank && first.health === second.health;
  const tieBroken = level && first.score === second.score;

  return (
    <>
      <div className="flex flex-col items-center gap-2 text-center">
        <h1
          ref={headingRef}
          tabIndex={-1}
          // Full width so a long username wraps instead of pushing past the screen
          className="w-full text-4xl break-words focus:outline-none sm:text-5xl"
        >
          {winners.length > 1
            ? "It's a draw!"
            : iWon
              ? "You win! 🎉"
              : `${winners[0]?.username ?? "Nobody"} wins!`}
        </h1>
        {tieBroken && (
          <p className="text-muted text-sm font-bold">
            Level on points, so the quicker total time on correct answers wins.
          </p>
        )}
        {level && !tieBroken && room.duel && (
          <p className="text-muted text-sm font-bold">Level on health, so the higher score wins.</p>
        )}
        {room.duel?.over && (
          <p className="text-muted text-sm font-bold">
            Knockout on question {room.currentIndex + 1} of {room.questionCount}!
          </p>
        )}
      </div>

      {/* In rank order for screen readers; arranged 2nd, 1st, 3rd on screen */}
      <ol className="flex w-full items-end justify-center gap-2 pt-2" aria-label="Podium">
        {top.map((p, i) => {
          const place = PLACES[Math.min(p.rank, 3) - 1];
          return (
            <li
              key={p.userId}
              // The podium rises from third place up to first
              style={{ animationDelay: `${(top.length - 1 - i) * 150}ms` }}
              className={`motion-safe:animate-rise flex max-w-40 min-w-0 flex-1 flex-col items-center gap-1 ${place.order}`}
            >
              <span aria-hidden="true" className="text-3xl">
                {MEDALS[p.rank - 1]}
              </span>
              <span className="sr-only">Position {p.rank}:</span>
              <Avatar avatar={p.avatar} id={p.userId} size="lg" />
              <span className="max-w-full truncate font-extrabold">{p.username}</span>
              <span
                style={{
                  backgroundColor: place.bg,
                  color: place.fg,
                  ["--edge-color" as string]: place.edge,
                }}
                className={`edge font-display flex w-full items-start justify-center rounded-t-2xl pt-2 text-2xl font-black tabular-nums ${place.height}`}
              >
                {room.duel ? (
                  <span>
                    <span aria-hidden="true">❤️ </span>
                    {inThousands(p.health ?? 0)}
                    <span className="sr-only"> health left</span>
                  </span>
                ) : (
                  p.score
                )}
              </span>
            </li>
          );
        })}
      </ol>

      <Card>
        <h2 className="mb-2 text-lg">Final scores</h2>
        <Scoreboard players={room.players} me={room.me} />
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <ButtonLink href="/rooms/new">Play again</ButtonLink>
        <ButtonLink href="/play" variant="secondary">
          Back to the hub
        </ButtonLink>
      </div>
    </>
  );
}
