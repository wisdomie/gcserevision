import Link from "next/link";
import { redirect } from "next/navigation";
import { SoundToggle } from "@/components/SoundToggle";
import { Wordmark } from "@/components/ui/Wordmark";
import { getMyProfile, isProfileComplete } from "@/lib/profile/server";

const navItem =
  "hover:bg-foreground/10 flex min-h-11 min-w-11 items-center justify-center rounded-2xl px-2 font-bold focus-visible:outline-3 focus-visible:outline-focus";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { userId, profile } = await getMyProfile();
  if (!userId) redirect("/login");
  if (!isProfileComplete(profile)) redirect("/onboarding");

  return (
    <div className="flex flex-1 flex-col">
      <header>
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-4 pt-3">
          <Link
            href="/play"
            aria-label="Past Paper Game: home"
            className="focus-visible:outline-focus min-h-11 content-center rounded-xl focus-visible:outline-3"
          >
            <Wordmark />
          </Link>
          <nav aria-label="Main" className="flex shrink-0 items-center gap-0.5 text-sm sm:gap-1">
            <SoundToggle />
            <Link href="/leaderboard" className={navItem}>
              <span aria-hidden="true" className="sm:mr-1">
                🏆
              </span>
              <span className="sr-only sm:not-sr-only">Leaderboard</span>
            </Link>
            <Link
              href="/profile"
              className={`${navItem} bg-foreground/10 gap-1.5 py-1 pr-3 pl-1`}
              aria-label={`Your profile: ${profile.username}, ${profile.xp} XP`}
            >
              <span
                aria-hidden="true"
                className="bg-go flex size-8 items-center justify-center rounded-full text-lg"
              >
                {profile.avatar}
              </span>
              <span className="hidden max-w-32 truncate sm:inline">{profile.username}</span>
              <span className="font-display whitespace-nowrap">{profile.xp} XP</span>
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 py-5">
        {children}
      </main>
    </div>
  );
}
