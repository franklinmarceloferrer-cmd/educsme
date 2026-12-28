import { describe, expect, it } from "vitest";
import { attachQuestionSource, htmlToText, parseAiQuestions } from "../../supabase/functions/extract-material-questions/validation";

describe("imported material question extraction", () => {
  it("converts rich text to readable source text", () => {
    expect(htmlToText("<h2>Practice</h2><p>What is 2 &amp; 2?</p><ul><li>Show your work</li></ul>"))
      .toBe("Practice\nWhat is 2 & 2?\n\n• Show your work");
  });

  it("keeps only validated question fields", () => {
    expect(parseAiQuestions({ questions: [{ question: " What is 2 + 2? ", answer: "", sourceExcerpt: "What is 2 + 2?" }] }))
      .toEqual([{ question: "What is 2 + 2?", answer: "", sourceExcerpt: "What is 2 + 2?" }]);
  });

  it("rejects questions without a source excerpt", () => {
    expect(() => parseAiQuestions({ questions: [{ question: "Invented?", answer: "", sourceExcerpt: "" }] })).toThrow("Invalid source excerpt");
  });

  it("attaches the trusted material source to every question", () => {
    const questions = parseAiQuestions({ questions: [
      { question: "Question one", answer: "Answer one", sourceExcerpt: "Question one" },
      { question: "Question two", answer: "", sourceExcerpt: "Question two" },
    ] });
    const sourced = attachQuestionSource(questions, {
      title: "Algebra practice",
      sourceUrl: "https://www.bbc.co.uk/bitesize/algebra",
      importedAt: "2026-12-28T12:00:00.000Z",
    });
    expect(sourced).toHaveLength(2);
    expect(sourced.every((question) => question.sourceUrl === "https://www.bbc.co.uk/bitesize/algebra")).toBe(true);
    expect(sourced.every((question) => question.importedAt === "2026-12-28T12:00:00.000Z")).toBe(true);
  });
});
