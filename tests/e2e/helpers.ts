import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

/** Service-role client for test-only lookups of hidden answers. Never used by the app's browser code. */
export function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new Error("E2E tests need NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  return createClient(url, key, { auth: { persistSession: false } });
}

export const uniqueUsername = () =>
  `e2e_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`.slice(0, 20);

/** Quick-play sign-up and onboarding through the UI. */
export async function signUp(
  page: Page,
  opts: { board?: string; tier?: "Foundation" | "Higher" } = {},
) {
  await page.goto("/login");
  await page.getByRole("button", { name: "Play now" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  const username = uniqueUsername();
  await page.getByLabel("Username").fill(username);
  await page.getByRole("radio", { name: "Avatar 🐼" }).check({ force: true });
  await page.getByLabel("Exam board").selectOption(opts.board ?? "aqa");
  await page.getByRole("radio", { name: opts.tier ?? "Higher" }).check();
  await page.getByRole("button", { name: "Save and start" }).click();
  await expect(page).toHaveURL(/\/play$/);
  return username;
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow, "page scrolls horizontally").toBe(false);
}

interface LineAnswer {
  value: number;
  min: number;
  max: number;
  step: number;
}

/** The hidden answer for a question instance, as the player would type or pick it. */
export async function correctAnswerFor(
  instanceId: string,
): Promise<{ mcqIndex?: number; text?: string; order?: number[]; line?: LineAnswer }> {
  const { data, error } = await adminClient()
    .from("question_secrets")
    .select("answer_spec, solution")
    .eq("instance_id", instanceId)
    .single();
  if (error) throw error;
  const spec = data.answer_spec as {
    kind: string;
    correctIndex?: number;
    order?: number[];
  };
  if (spec.kind === "mcq") return { mcqIndex: spec.correctIndex };
  if (spec.kind === "order") return { order: spec.order };
  if (spec.kind === "estimate") return { line: data.answer_spec as LineAnswer };
  return { text: (data.solution as { final: string }).final };
}

/** Test-only: replace the hidden answer of a served question so the expected marking is known. */
export async function setHiddenAnswer(instanceId: string, answerSpec: object, final: string) {
  const { error } = await adminClient()
    .from("question_secrets")
    .update({ answer_spec: answerSpec, solution: { steps: ["(test)"], final } })
    .eq("instance_id", instanceId);
  if (error) throw error;
}

/** Use the plain text answer box (the choice is remembered in localStorage). */
export async function switchToPlainTextBox(page: Page) {
  const toggle = page.getByRole("button", { name: "Use a plain text box instead" });
  if (await toggle.isVisible()) await toggle.click();
}

/** Plays a whole solo session through the API, answering every question right or wrong. Returns the final score. */
export async function playSessionViaApi(
  page: Page,
  topicSlug: string,
  count: 5 | 10,
  right: boolean,
) {
  const start = await page.request.post("/api/solo/start", {
    data: { topicSlugs: [topicSlug], count, timed: false },
  });
  expect(start.status()).toBe(201);
  const state = await start.json();
  let current = state.current;
  let score = 0;
  while (current) {
    const raw = await rawAnswerFor(current.question.instanceId, right);
    const res = await page.request.post("/api/solo/answer", {
      data: { sessionId: state.sessionId, instanceId: current.question.instanceId, raw },
    });
    expect(res.status()).toBe(200);
    const result = await res.json();
    expect(result.correct).toBe(right);
    score = result.score;
    current = result.next;
  }
  return score;
}

/** Answers the question on screen (a solo or live-room question card), right or wrong. */
export async function answerOnScreen(page: Page, right: boolean) {
  const card = page.locator("[data-instance-id]");
  const instanceId = (await card.getAttribute("data-instance-id"))!;
  const { mcqIndex, text, order, line } = await correctAnswerFor(instanceId);
  if (mcqIndex !== undefined) {
    const radios = card.getByRole("radio");
    const count = await radios.count();
    await radios.nth(right ? mcqIndex : (mcqIndex + 1) % count).check();
  } else if (order) {
    await arrangeCards(page, right ? order : wrongOrder(order));
  } else if (line) {
    await page.getByRole("slider", { name: "Your answer" }).fill(onLine(line, right));
  } else {
    // Typed answers go in the plain text box (the maths keyboard has its own test)
    await switchToPlainTextBox(page);
    await page.getByRole("textbox", { name: "Your answer" }).fill(right ? text! : "999999");
  }
}

/**
 * The right order reversed: every card but one has to move, so it scores 0
 * on every bank question (3 or more cards, at most 2 marks).
 */
const wrongOrder = (order: number[]) => [...order].reverse();

/** The slider stop nearest the answer, or the end of the line furthest from it (scores 0). */
function onLine({ value, min, max, step }: LineAnswer, right: boolean): string {
  if (!right) return String(value - min > max - value ? min : max);
  return String(Number((min + Math.round((value - min) / step) * step).toFixed(6)));
}

/** Puts the ordering cards on screen into `target` (card positions as dealt) with the move buttons. */
export async function arrangeCards(page: Page, target: number[]) {
  const cards = page.getByRole("list", { name: "Your order" }).getByRole("listitem");
  const current = target.map((_, i) => i);
  for (let k = 0; k < target.length; k++) {
    for (let at = current.indexOf(target[k]!); at > k; at--) {
      await cards
        .nth(at)
        .getByRole("button", { name: /^Move up/ })
        .click();
      [current[at - 1], current[at]] = [current[at]!, current[at - 1]!];
    }
  }
}

/** The raw answer to send through the API, right or wrong. */
export async function rawAnswerFor(instanceId: string, right: boolean): Promise<string> {
  const { mcqIndex, text, order, line } = await correctAnswerFor(instanceId);
  if (mcqIndex !== undefined) return String(right ? mcqIndex : (mcqIndex + 1) % 4);
  if (order) return JSON.stringify(right ? order : wrongOrder(order));
  if (line) return onLine(line, right);
  return right ? text! : "999999";
}
