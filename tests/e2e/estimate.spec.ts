import { expect, test } from "@playwright/test";
import { adminClient, expectNoHorizontalScroll, setHiddenAnswer, signUp } from "./helpers";

test("a number-line question scores by closeness and shows both marks", async ({ page }) => {
  await signUp(page);
  const start = await page.request.post("/api/solo/start", {
    data: { topicSlugs: ["basic-probability"], count: 5, timed: false },
  });
  const { sessionId, current } = await start.json();
  const instanceId = current.question.instanceId as string;

  // Any question will do: turn the first one into a number line with a known answer
  const admin = adminClient();
  const line = { min: 0, max: 100, step: 1, unit: "cm" };
  const { error } = await admin
    .from("question_instances")
    .update({
      public_payload: {
        promptMd: "Estimate the length.",
        inputType: "estimate",
        line,
        marks: 1,
        calculator: "either",
        topicName: "Probability",
      },
      marks: 1,
    })
    .eq("id", instanceId);
  expect(error).toBeNull();
  await setHiddenAnswer(instanceId, { kind: "estimate", value: 40, ...line }, "40 cm");

  await page.goto(`/play/solo/${sessionId}`);
  const slider = page.getByRole("slider", { name: "Your answer" });
  const check = page.getByRole("button", { name: "Check answer" });
  await expect(slider).toBeVisible();
  await expect(check).toBeDisabled();
  await expectNoHorizontalScroll(page);

  // The slider works from the keyboard
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "51 cm");
  await slider.fill("50");
  await check.click();

  await expect(page.getByRole("heading", { name: "Close!" })).toBeVisible();
  await expect(page.getByText("You were 10 cm out")).toBeVisible();
  await expect(page.getByText("You: 50 cm")).toBeVisible();
  await expect(page.getByRole("figure").getByText("Answer: 40 cm")).toBeVisible();
  // 10% of the line out: 1 - (0.10 - 0.03) / 0.22 of 100 points
  const { data } = await admin
    .from("answers")
    .select("points, is_correct, marks_awarded")
    .eq("instance_id", instanceId)
    .single();
  expect(data).toEqual({ points: 68, is_correct: false, marks_awarded: 0 });
  await expectNoHorizontalScroll(page);
});
