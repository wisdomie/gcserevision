import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { bankQuestionFromRecord } from "@/lib/content/bank";
import { parseCsv, parseCsvRecords } from "@/lib/content/csv";
import { listGenerators } from "@/lib/engine/generators/registry";
import { loadBank } from "../../scripts/import-questions";

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, commas and newlines inside quotes", () => {
    expect(parseCsv('a,b\n"x, y","say ""hi"""\n"two\nlines",z\r\n')).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"'],
      ["two\nlines", "z"],
    ]);
  });
  it("skips blank lines and rejects an unclosed quote", () => {
    expect(parseCsv("a\n\n b \n")).toEqual([["a"], [" b "]]);
    expect(() => parseCsv('a,"b')).toThrow(/not closed/);
  });
  it("keys records by the header and checks the field count", () => {
    expect(parseCsvRecords("x,y\n1,2")).toEqual([{ x: "1", y: "2" }]);
    expect(() => parseCsvRecords("x,y\n1")).toThrow(/row 2/);
  });
});

const record = (over: Record<string, string> = {}) => ({
  slug: "test-q",
  topic: "fractions",
  tier: "both",
  calculator: "non-calc",
  boards: "all",
  difficulty: "2",
  marks: "2",
  kind: "integer",
  prompt: "How many sweets are left?",
  options: "",
  answer: "12",
  dp: "",
  unit: "",
  steps: "First || Second",
  final: "12",
  form: "",
  variable: "",
  ...over,
});

describe("bankQuestionFromRecord: order", () => {
  const order = (over: Record<string, string> = {}) =>
    record({
      kind: "order",
      marks: "2",
      prompt: "Put these numbers in order, smallest first.",
      answer: "0.05|$\\frac{1}{4}$|0.3|$\\frac{1}{2}$",
      final: "0.05, 1/4, 0.3, 1/2",
      ...over,
    });
  it("stores the cards from the answer column in the right order", () => {
    const q = bankQuestionFromRecord(order());
    expect(q).toMatchObject({
      inputType: "order",
      options: ["0.05", "$\\frac{1}{4}$", "0.3", "$\\frac{1}{2}$"],
      answerSpec: { kind: "order", order: [0, 1, 2, 3] },
    });
  });
  it("needs 3 to 8 different cards and no options column", () => {
    expect(() => bankQuestionFromRecord(order({ answer: "a|b" }))).toThrow(/3 to 8/);
    expect(() => bankQuestionFromRecord(order({ answer: "a|b|c|d|e|f|g|h|i" }))).toThrow(/3 to 8/);
    expect(() => bankQuestionFromRecord(order({ answer: "a|b|a" }))).toThrow(/differ/);
    expect(() => bankQuestionFromRecord(order({ answer: "a||b" }))).toThrow(/empty/);
    expect(() => bankQuestionFromRecord(order({ options: "a|b|c" }))).toThrow(/only mcq/);
  });
});

describe("bankQuestionFromRecord: estimate", () => {
  const estimate = (over: Record<string, string> = {}) =>
    record({
      kind: "estimate",
      answer: "7.07",
      final: "7.07",
      min: "0",
      max: "10",
      step: "0.1",
      ...over,
    });
  it("builds a number line", () => {
    expect(bankQuestionFromRecord(estimate())).toMatchObject({
      inputType: "estimate",
      answerSpec: { kind: "estimate", value: 7.07, min: 0, max: 10, step: 0.1 },
    });
    expect(
      bankQuestionFromRecord(estimate({ unit: "cm", final: "7.07 cm" })).answerSpec,
    ).toMatchObject({ unit: "cm" });
  });
  it("needs a whole line with the answer on it", () => {
    expect(() => bankQuestionFromRecord(estimate({ max: "" }))).toThrow(/min, max and step/);
    expect(() => bankQuestionFromRecord(estimate({ max: "5" }))).toThrow(/inside the line/);
    expect(() => bankQuestionFromRecord(estimate({ step: "2" }))).toThrow(/too big/);
  });
});

describe("bankQuestionFromRecord", () => {
  it("builds a checked question", () => {
    const q = bankQuestionFromRecord(record({ prompt: "Line one.\\n\\nLine two?" }));
    expect(q).toMatchObject({
      slug: "test-q",
      inputType: "numeric",
      answerSpec: { kind: "integer", value: 12 },
      solution: { steps: ["First", "Second"], final: "12" },
      promptMd: "Line one.\n\nLine two?",
      boards: "all",
    });
  });

  it("supports every answer kind", () => {
    expect(
      bankQuestionFromRecord(record({ kind: "money", answer: "7.50", final: "£7.50" })).answerSpec,
    ).toEqual({ kind: "decimal", value: 7.5, tolerance: 0.004 });
    expect(
      bankQuestionFromRecord(
        record({ kind: "decimal", answer: "91.786", dp: "1", unit: "cm", final: "91.8 cm" }),
      ).answerSpec,
    ).toEqual({ kind: "decimal", value: 91.786, dp: 1, unit: "cm" });
    expect(
      bankQuestionFromRecord(record({ kind: "fraction", answer: "3/8", final: "3/8" })).inputType,
    ).toBe("fraction");
    expect(
      bankQuestionFromRecord(record({ kind: "percentage", answer: "15", final: "15%" })).inputType,
    ).toBe("numeric");
    expect(
      bankQuestionFromRecord(record({ kind: "ratio", answer: "3:2", final: "3:2" })).answerSpec,
    ).toEqual({
      kind: "ratio",
      parts: [3, 2],
    });
    const mcq = bankQuestionFromRecord(
      record({ kind: "mcq", options: "a|b|c|d", answer: "c", final: "c" }),
    );
    expect(mcq).toMatchObject({
      options: ["a", "b", "c", "d"],
      answerSpec: { kind: "mcq", correctIndex: 2 },
    });
    expect(bankQuestionFromRecord(record({ boards: "aqa;ocr" })).boards).toEqual(["aqa", "ocr"]);
  });

  it("supports algebra answers", () => {
    const expr = bankQuestionFromRecord(
      record({
        kind: "expression",
        answer: "3(x + 2y)",
        form: "factorised",
        final: "$3(x + 2y)$",
      }),
    );
    expect(expr).toMatchObject({
      inputType: "expression",
      answerSpec: {
        kind: "expression",
        latex: "3(x + 2y)",
        variables: ["x", "y"],
        form: "factorised",
      },
    });
    // Commands such as \frac are not variables, and old CSVs have no form column
    const noForm: Record<string, string> = record({
      kind: "expression",
      answer: "\\frac{a}{2}",
      final: "$\\frac{a}{2}$",
    });
    delete noForm.form;
    expect(bankQuestionFromRecord(noForm).answerSpec).toEqual({
      kind: "expression",
      latex: "\\frac{a}{2}",
      variables: ["a"],
    });
    expect(
      bankQuestionFromRecord(
        record({ kind: "solutions", answer: "2;-5", final: "$x = 2$ or $x = -5$" }),
      ).answerSpec,
    ).toEqual({ kind: "solutions", variable: "x", values: [2, -5] });
    expect(
      bankQuestionFromRecord(
        record({ kind: "solutions", answer: "4", variable: "t", final: "$t = 4$" }),
      ).answerSpec,
    ).toEqual({ kind: "solutions", variable: "t", values: [4] });
    expect(() =>
      bankQuestionFromRecord(
        record({
          kind: "expression",
          answer: "x^2 + 5x + 6",
          form: "factorised",
          final: "$x^2 + 5x + 6$",
        }),
      ),
    ).toThrow(/fails the checker/);
    expect(
      bankQuestionFromRecord(
        record({ kind: "standard-form", answer: "3.2e-5", final: "$3.2 \\times 10^{-5}$" }),
      ).answerSpec,
    ).toEqual({ kind: "standardForm", mantissa: 3.2, exponent: -5 });
    expect(() =>
      bankQuestionFromRecord(record({ kind: "standard-form", answer: "32000", final: "32000" })),
    ).toThrow(/3.2e5/);
  });

  it("supports keyword answers for recall questions", () => {
    const q = bankQuestionFromRecord(
      record({
        subject: "biology",
        topic: "photosynthesis",
        kind: "keywords",
        answer: "light|sunlight;carbon dioxide|co2",
        need: "1",
        reject: "oxygen",
        wrong: "water|oxygen and light",
        final: "Light",
      }),
    );
    expect(q).toMatchObject({
      subjectSlug: "biology",
      inputType: "text",
      answerSpec: {
        kind: "keywords",
        groups: [
          ["light", "sunlight"],
          ["carbon dioxide", "co2"],
        ],
        need: 1,
        reject: ["oxygen"],
      },
    });
    expect(bankQuestionFromRecord(record()).subjectSlug).toBe("maths");
    expect(() =>
      bankQuestionFromRecord(
        record({ kind: "keywords", answer: "light", wrong: "Lights.", final: "light" }),
      ),
    ).toThrow(/"Lights." is marked correct/);
  });

  it("rejects mistakes", () => {
    expect(() => bankQuestionFromRecord(record({ final: "13" }))).toThrow(/fails the checker/);
    expect(() =>
      bankQuestionFromRecord(record({ kind: "mcq", options: "a|b|c", answer: "a", final: "a" })),
    ).toThrow(/4 options/);
    expect(() =>
      bankQuestionFromRecord(record({ kind: "mcq", options: "a|b|c|d", answer: "e", final: "e" })),
    ).toThrow(/not one of the options/);
    expect(() => bankQuestionFromRecord(record({ options: "a|b" }))).toThrow(/only mcq/);
    expect(() => bankQuestionFromRecord(record({ boards: "xyz" }))).toThrow(/unknown board/);
    expect(() =>
      bankQuestionFromRecord(record({ kind: "fraction", answer: "0.5", final: "1/2" })),
    ).toThrow(/3\/4/);
    expect(() => bankQuestionFromRecord(record({ slug: "Bad Slug" }))).toThrow();
  });
});

describe("the question bank", () => {
  const { questions, errors } = loadBank();
  const seed = readFileSync(join(__dirname, "..", "..", "supabase", "seed.sql"), "utf8");
  const generatedTopics = new Set(listGenerators().map((g) => g.topicSlug));

  it("has about 250 maths and 210 biology questions, all valid", () => {
    expect(errors).toEqual([]);
    const count = (subject: string) => questions.filter((q) => q.subjectSlug === subject).length;
    expect(count("maths")).toBeGreaterThanOrEqual(240);
    expect(count("biology")).toBeGreaterThanOrEqual(210);
  });

  it("has at least 6 questions for every topic it covers (5 for Triple-only topics)", () => {
    const biology = readFileSync(
      join(__dirname, "..", "..", "supabase", "migrations", "20261010000000_biology.sql"),
      "utf8",
    );
    const tripleOnly = biology.slice(biology.indexOf("-- Separate (Triple) Biology only"));
    const counts = new Map<string, number>();
    for (const q of questions) counts.set(q.topicSlug, (counts.get(q.topicSlug) ?? 0) + 1);
    for (const [topic, n] of counts)
      expect(n, topic).toBeGreaterThanOrEqual(tripleOnly.includes(`('${topic}',`) ? 5 : 6);
  });

  it("uses seeded topics; maths ones already have generated questions", () => {
    const biology = readFileSync(
      join(__dirname, "..", "..", "supabase", "migrations", "20261010000000_biology.sql"),
      "utf8",
    );
    for (const q of questions) {
      if (q.subjectSlug === "maths") {
        expect(seed, q.slug).toContain(`('${q.topicSlug}',`);
        // So the topic shows in the topic picker
        expect(generatedTopics, q.slug).toContain(q.topicSlug);
      } else {
        expect(q.subjectSlug, q.slug).toBe("biology");
        expect(biology, q.slug).toContain(`('${q.topicSlug}',`);
      }
    }
  });

  it("keeps biology topic slugs apart from maths ones", () => {
    // Games match generators to topics by slug, so subjects must not share one
    const biologyTopics = new Set(
      questions.filter((q) => q.subjectSlug === "biology").map((q) => q.topicSlug),
    );
    expect(biologyTopics.size).toBeGreaterThanOrEqual(33);
    for (const slug of biologyTopics) {
      expect(generatedTopics.has(slug), slug).toBe(false);
      expect(seed, slug).not.toContain(`('${slug}',`);
    }
  });

  it("has clean text with balanced maths delimiters", () => {
    for (const q of questions) {
      for (const text of [
        q.promptMd,
        ...q.solution.steps,
        q.solution.final,
        ...(q.options ?? []),
      ]) {
        expect(text, q.slug).not.toMatch(/NaN|undefined|\|\|/);
        expect(
          (text.replace(/\\\$/g, "").match(/\$/g) ?? []).length % 2,
          `${q.slug}: ${text}`,
        ).toBe(0);
      }
    }
  });

  it("never puts the answer to an estimate in the middle, where the slider starts", () => {
    for (const { slug, answerSpec: s } of questions) {
      if (s.kind !== "estimate") continue;
      expect(Math.abs((s.value - s.min) / (s.max - s.min) - 0.5), slug).toBeGreaterThan(0.05);
    }
  });

  it("spreads questions across topics and difficulties", () => {
    expect(new Set(questions.map((q) => q.topicSlug)).size).toBeGreaterThanOrEqual(20);
    expect(new Set(questions.map((q) => q.difficulty)).size).toBeGreaterThanOrEqual(4);
  });
});
