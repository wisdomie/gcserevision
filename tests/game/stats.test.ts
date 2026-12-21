import { describe, expect, it } from "vitest";
import {
  percent,
  progressText,
  subjectProgress,
  topicReport,
  type TopicStat,
} from "@/lib/game/stats";

const stat = (slug: string, attempts: number, correct: number): TopicStat => ({
  slug,
  name: slug[0].toUpperCase() + slug.slice(1),
  attempts,
  correct,
});

describe("subjectProgress", () => {
  const topics = ["fractions", "ratio", "surds", "angles"];
  it("counts the topics tried and the share of answers that were right", () => {
    const p = subjectProgress(topics, [stat("fractions", 6, 5), stat("ratio", 4, 1)]);
    expect(p).toEqual({ total: 4, practised: 2, accuracy: 0.6 });
    expect(progressText(p)).toBe("2 of 4 topics tried, 60% right");
  });
  it("leaves out topics the player can't practise, such as after changing tier", () => {
    const p = subjectProgress(topics, [stat("fractions", 3, 3), stat("vectors", 9, 0)]);
    expect(p).toEqual({ total: 4, practised: 1, accuracy: 1 });
  });
  it("waits for a few answers before judging", () => {
    expect(progressText(subjectProgress(topics, [stat("surds", 2, 0)]))).toBe(
      "1 of 4 topics tried",
    );
    expect(progressText(subjectProgress(topics, []))).toBe("4 topics to try");
  });
});

describe("topicReport", () => {
  it("picks strongest and weakest by accuracy among judged topics", () => {
    const r = topicReport([
      stat("fractions", 10, 9),
      stat("ratio", 10, 3),
      stat("algebra", 5, 5),
      stat("averages", 4, 2),
      stat("surds", 2, 0), // not enough attempts to judge
      stat("unseen", 0, 0),
    ]);
    expect(r.strongest.map((s) => s.slug)).toEqual(["algebra", "fractions"]);
    expect(r.weakest.map((s) => s.slug)).toEqual(["ratio", "averages"]);
    expect(r.needMorePractice.map((s) => s.slug)).toEqual(["surds"]);
    expect(r.all.map((s) => s.slug)).toEqual([
      "algebra",
      "averages",
      "fractions",
      "ratio",
      "surds",
    ]);
  });

  it("never lists a topic as both strongest and weakest", () => {
    const one = topicReport([stat("fractions", 5, 5)]);
    expect(one.strongest.map((s) => s.slug)).toEqual(["fractions"]);
    expect(one.weakest).toEqual([]);
    const two = topicReport([stat("a", 5, 5), stat("b", 5, 1)]);
    expect(two.strongest.map((s) => s.slug)).toEqual(["a"]);
    expect(two.weakest.map((s) => s.slug)).toEqual(["b"]);
  });

  it("breaks ties on more attempts, then name", () => {
    const r = topicReport(
      [stat("b", 4, 4), stat("a", 4, 4), stat("c", 8, 8), stat("d", 4, 0), stat("e", 8, 0)],
      2,
    );
    expect(r.strongest.map((s) => s.slug)).toEqual(["c", "a"]);
    expect(r.weakest.map((s) => s.slug)).toEqual(["e", "d"]);
  });

  it("handles no data", () => {
    expect(topicReport([])).toEqual({ strongest: [], weakest: [], needMorePractice: [], all: [] });
  });

  it("caps accuracy at 100%", () => {
    expect(topicReport([stat("x", 3, 5)]).all[0].accuracy).toBe(1);
    expect(percent(2 / 3)).toBe("67%");
  });
});
