import { JoinRoomForm } from "@/components/game/JoinRoomForm";
import { ButtonLink } from "@/components/ui/Button";
import { getUserId } from "@/lib/supabase/auth";

export default async function Home({ searchParams }: PageProps<"/">) {
  const { deleted } = await searchParams;
  const signedIn = (await getUserId()) !== null;
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      {deleted === "1" && (
        <p
          role="status"
          className="border-border bg-surface w-full rounded-2xl border px-4 py-3 text-sm"
        >
          Your account and all your data have been deleted.
        </p>
      )}
      <div className="flex flex-col items-center gap-2">
        <span
          aria-hidden="true"
          className="bg-go text-go-foreground font-display rounded-lg px-2.5 py-0.5 text-sm font-black tracking-widest"
        >
          GCSE
        </span>
        <h1 className="text-5xl leading-none uppercase sm:text-6xl">Past Paper Game</h1>
      </div>
      <p className="text-muted text-lg font-semibold">
        Practise GCSE exam-style questions for your exam board and tier, get instant worked
        solutions, and compete with friends.
      </p>
      <ButtonLink href="/play" className="w-full max-w-xs text-xl">
        Play now
      </ButtonLink>
      <div className="border-border bg-surface w-full max-w-xs rounded-3xl border p-4 text-left">
        <JoinRoomForm signedIn={signedIn} />
      </div>
    </main>
  );
}
