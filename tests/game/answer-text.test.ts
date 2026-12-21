import { describe, expect, it } from "vitest";
import { answerText } from "@/lib/game/answer-text";

describe("answerText", () => {
  const options = ["Mouth", "Stomach", "Lungs"];
  it("shows picked options as their text", () => {
    expect(answerText({ inputType: "mcq", options }, "1")).toBe("Stomach");
    expect(answerText({ inputType: "order", options }, "[2,0,1]")).toBe("Lungs → Mouth → Stomach");
  });
  it("leaves typed and unreadable answers alone", () => {
    expect(answerText({ inputType: "numeric" }, "42")).toBe("42");
    expect(answerText({ inputType: "mcq", options }, "9")).toBe("9");
    expect(answerText({ inputType: "order", options }, "[0]")).toBe("[0]");
  });
});
