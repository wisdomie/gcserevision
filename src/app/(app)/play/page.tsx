import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { JoinRoomForm } from "@/components/game/JoinRoomForm";
import { SUBJECT_STYLE } from "@/components/game/subjectStyle";
import { dailyDate } from "@/lib/game/daily";
import { progressText, subjectProgress } from "@/lib/game/stats";
import { SUBJECTS, type SubjectSlug } from "@/lib/game/subjects";
import { topicGroups } from "@/lib/game/topic-groups";
import { getMyProfile, settingsFor, type MyProfile } from "@/lib/profile/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Play · Past Paper Game" };

// Accessible names keep the wording players (and the e2e tests) already know
const SUBJECT_LINK: Record<string, { href: string; label: string }> = {
  maths: { href: "/play/solo", label: "Start practising Maths" },
  biology: { href: "/play/solo?subject=biology", label: "Practise Biology" },
};

/** The subject's topics for this player's settings; null until they have chosen them. */
async function myTopics(profile: MyProfile | null, subject: SubjectSlug) {
  const settings = settingsFor(profile, subject);
  if (!settings) return null;
  const { tier, board, course } = settings;
  const groups = await topicGroups({ tier, board: board?.slug }, subject, course);
  return groups.flatMap((g) => g.topics.map((t) => t.slug));
}

export default async function PlayHub() {
  const { profile } = await getMyProfile();
  const supabase = await createClient();
  const [{ data: streak }, { data: today }, { data: stats }, ...topics] = await Promise.all([
    supabase.rpc("my_daily_streak"),
    supabase
      .from("solo_sessions")
      .select("finished_at")
      .eq("settings->>mode", "daily")
      .eq("settings->>date", dailyDate())
      .maybeSingle(),
    supabase.from("topic_stats").select("attempts, correct, topics(slug)"),
    ...SUBJECTS.map((s) => myTopics(profile, s.slug)),
  ]);
  const myStats = (stats ?? []).flatMap(({ topics: topic, attempts, correct }) =>
    topic ? [{ slug: topic.slug, attempts, correct }] : [],
  );
  const doneToday = Boolean(today?.finished_at);
  return (
    <>
      <div className="flex flex-col gap-0.5">
        <p className="text-muted font-bold">Hi {profile?.username} 👋</p>
        <h1 className="font-display text-3xl leading-tight font-black italic sm:text-4xl">
          What are we revising today?
        </h1>
        <p className="text-muted text-sm font-semibold">
          {profile?.board?.name} · {profile?.tier === "higher" ? "Higher" : "Foundation"} tier
        </p>
      </div>

      <section
        aria-labelledby="daily-heading"
        className="bg-go text-go-foreground edge flex flex-col gap-3 rounded-3xl p-4 [--edge-color:var(--go-edge)] sm:flex-row sm:items-center sm:justify-between sm:p-5"
      >
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2
            id="daily-heading"
            className="font-display text-xs font-black tracking-[0.15em] uppercase"
          >
            Daily challenge
          </h2>
          <p className="text-lg leading-snug font-black">
            {doneToday ? "Done for today!" : "Five questions, same for everyone"}
          </p>
          <p className="text-sm font-bold">
            {doneToday ? "A new one arrives at midnight." : "Compare with your friends."}
            {(streak ?? 0) > 0 && (
              <span aria-label={`Daily streak: ${streak} day${streak === 1 ? "" : "s"}`}>
                {" "}
                🔥 {streak}
              </span>
            )}
          </p>
        </div>
        <ButtonLink
          href="/play/daily"
          variant="ink"
          className="w-full shrink-0 text-base sm:w-auto"
        >
          {doneToday ? "See today's results" : today ? "Carry on" : "Play today's challenge"}
        </ButtonLink>
      </section>

      <section aria-labelledby="subjects-heading" className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
          <h2 id="subjects-heading" className="font-display text-xl font-extrabold">
            Your subjects
          </h2>
          <p className="text-muted text-sm font-semibold">Solo practice with worked solutions</p>
        </div>
        <ul className="grid grid-cols-2 gap-4">
          {SUBJECTS.map((s, i) => {
            const style = SUBJECT_STYLE[s.slug];
            const link = SUBJECT_LINK[s.slug];
            const slugs = topics[i];
            const progress = slugs && subjectProgress(slugs, myStats);
            return (
              <li key={s.slug}>
                <Link
                  href={link.href}
                  aria-label={link.label}
                  aria-describedby={`${s.slug}-progress`}
                  style={{ backgroundColor: style.bg, ["--edge-color" as string]: style.edge }}
                  className="edge active:edge-pressed focus-visible:outline-focus flex min-h-28 flex-col justify-between gap-3 rounded-3xl p-4 text-white transition-[transform,box-shadow] focus-visible:outline-3 focus-visible:outline-offset-2"
                >
                  <span
                    aria-hidden="true"
                    className="font-display flex size-11 items-center justify-center rounded-xl bg-white/20 text-xl font-black"
                  >
                    {style.badge}
                  </span>
                  <span className="flex items-end justify-between gap-2">
                    <span className="text-lg leading-tight font-black">{s.name}</span>
                    <span aria-hidden="true" className="font-display text-xl font-black">
                      →
                    </span>
                  </span>
                  <span className="flex flex-col gap-1.5">
                    <span
                      aria-hidden="true"
                      className="block h-2.5 overflow-hidden rounded-full bg-black/25"
                    >
                      {progress && progress.practised > 0 && (
                        <span
                          style={{ width: `${(progress.practised / progress.total) * 100}%` }}
                          className="bg-go block h-full min-w-2.5 rounded-full"
                        />
                      )}
                    </span>
                    <span id={`${s.slug}-progress`} className="text-xs leading-snug font-bold">
                      {progress ? progressText(progress) : "Choose your exam board to start"}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="friends-heading" className="flex flex-col gap-3">
        <h2 id="friends-heading" className="font-display text-xl font-extrabold">
          Play with friends
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="flex flex-col gap-3">
            <p className="text-muted text-sm font-semibold">
              A live room for up to 20, or a 1 v 1 duel. Share the code to invite people.
            </p>
            <ButtonLink href="/rooms/new" className="mt-auto">
              Create a room
            </ButtonLink>
          </Card>
          <Card className="flex flex-col gap-2">
            <p className="text-muted text-sm font-semibold">Got a code from a friend? Jump in.</p>
            <JoinRoomForm signedIn />
          </Card>
        </div>
      </section>
    </>
  );
}
