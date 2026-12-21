import { expect, test } from "@playwright/test";
import { answerOnScreen, expectNoHorizontalScroll, signUp } from "./helpers";

// PLAN.md Phase 2c: health bars, harder hits and a knockout.
test.use({ viewport: { width: 360, height: 740 } });
test.describe.configure({ timeout: 120_000 });

test("a one-sided duel ends early when a player runs out of health", async ({
  page: host,
  browser,
}) => {
  await signUp(host);
  const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const guest = await context.newPage();
  await signUp(guest);

  const res = await host.request.post("/api/rooms", {
    data: {
      mode: "duel",
      board: null,
      tier: "higher",
      topicSlugs: ["fractions", "percentages"],
      questionCount: 10,
      secondsPerQuestion: 60,
    },
  });
  const { code } = await res.json();
  await host.goto(`/rooms/${code}`);
  await expect(host.getByText(/You both start with 4,000 health/)).toBeVisible();
  await guest.goto(`/rooms/${code}`);
  await guest.getByRole("button", { name: "Join this room" }).click();

  const health = (await (await host.request.get(`/api/rooms/${code}`)).json()) as {
    players: { health: number }[];
  };
  expect(health.players.map((p) => p.health)).toEqual([4000, 4000]);

  // The host gets everything right and the guest everything wrong, so the
  // guest loses about 1000, 1000, 1100 and then 1.5 times as much
  for (let i = 1; i <= 4; i++) {
    for (const page of [host, guest]) {
      await expect(page.getByText(`Question ${i} of 10`)).toBeVisible({ timeout: 15_000 });
      await expect(page.getByRole("list", { name: "Health" })).toBeVisible();
    }
    if (i === 4) await expect(guest.getByText("×1.5 damage")).toBeVisible();
    await expectNoHorizontalScroll(guest);
    await Promise.all([
      answerOnScreen(host, true).then(() =>
        host.getByRole("button", { name: "Lock in answer" }).click(),
      ),
      answerOnScreen(guest, false).then(() =>
        guest.getByRole("button", { name: "Lock in answer" }).click(),
      ),
    ]);
    await expect(guest.getByRole("heading", { name: "Not quite" })).toBeVisible();
    await expect(
      guest.getByRole("list", { name: "Health" }).getByText(/−[\d,]+ on this question/),
    ).toBeVisible();
    await expect(guest.getByRole("table", { name: "Scoreboard" })).toHaveCount(0);
    await expectNoHorizontalScroll(guest);
  }

  await expect(guest.getByText("Knockout! Final results coming up…")).toBeVisible();
  await expect(host.getByRole("heading", { name: "You win! 🎉" })).toBeVisible({ timeout: 15_000 });
  await expect(guest.getByText("Knockout on question 4 of 10!")).toBeVisible();
  await expect(guest.getByRole("list", { name: "Podium" })).toContainText("4,000 health left");
  await expectNoHorizontalScroll(guest);
  await context.close();
});
