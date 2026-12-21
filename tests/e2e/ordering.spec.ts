import { expect, test } from "@playwright/test";
import {
  answerOnScreen,
  arrangeCards,
  correctAnswerFor,
  expectNoHorizontalScroll,
  signUp,
} from "./helpers";

// Phase 2a: put the cards in order, by dragging or with the move buttons.
test.use({ viewport: { width: 360, height: 740 } });

test("a player puts cards in order and is marked on the order", async ({ page }) => {
  await signUp(page);
  const science = await page.request.post("/api/profile/science", {
    data: { board: "aqa", tier: "higher", course: "combined" },
  });
  expect(science.status()).toBe(200);
  // Classification has only bank questions, so 10 of them include its ordering question
  const start = await page.request.post("/api/solo/start", {
    data: { subject: "biology", topicSlugs: ["classification"], count: 10, timed: false },
  });
  expect(start.status()).toBe(201);
  await page.goto(`/play/solo/${(await start.json()).sessionId}`);

  const cards = page.getByRole("list", { name: "Your order" });
  for (let i = 1; i <= 10; i++) {
    await expect(page.getByText(`Question ${i} of 10`)).toBeVisible();
    if (await cards.isVisible()) break;
    await answerOnScreen(page, true);
    await page.getByRole("button", { name: "Check answer" }).click();
    await page.getByRole("button", { name: i < 10 ? "Next question" : "See results" }).click();
  }
  await expect(cards).toBeVisible();
  await expect(cards.getByRole("listitem")).toHaveCount(7);
  await expectNoHorizontalScroll(page);

  // The move buttons say which card they move, and the move is announced
  const first = cards.getByRole("listitem").first();
  await expect(first.getByRole("button", { name: /^Move up/ })).toBeDisabled();
  const down = first.getByRole("button", { name: /^Move down: / });
  const firstCard = (await down.getAttribute("aria-label"))!.replace("Move down: ", "");
  await down.click();
  await expect(page.getByText(`${firstCard} moved to position 2 of 7`)).toBeAttached();
  await expect(cards.getByRole("listitem").nth(1)).toContainText(firstCard);
  // Back as dealt, which arrangeCards() starts from
  await cards
    .getByRole("listitem")
    .nth(1)
    .getByRole("button", { name: `Move up: ${firstCard}` })
    .click();

  const instanceId = (await page.locator("[data-instance-id]").getAttribute("data-instance-id"))!;
  const { order } = await correctAnswerFor(instanceId);
  await arrangeCards(page, order!);
  await expect(cards.getByRole("listitem").first()).toContainText("Kingdom");
  await expect(cards.getByRole("listitem").last()).toContainText("Species");
  await page.getByRole("button", { name: "Check answer" }).click();

  await expect(page.getByRole("heading", { level: 2, name: "Correct!" })).toBeVisible();
  await expect(page.getByText("Answer:", { exact: true })).toBeVisible();
  // The order stays on screen, but can't be changed any more
  await expect(cards.getByRole("button")).toHaveCount(0);
  await expectNoHorizontalScroll(page);
});
