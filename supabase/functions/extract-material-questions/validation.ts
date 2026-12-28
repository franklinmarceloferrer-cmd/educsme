export interface AiPracticeQuestion {
  question: string;
  answer: string;
  sourceExcerpt: string;
}

export interface MaterialQuestionSource {
  title: string;
  sourceUrl: string;
  importedAt: string;
}

export interface SourcedPracticeQuestion extends AiPracticeQuestion {
  materialTitle: string;
  sourceUrl: string;
  importedAt: string;
}

const MAX_QUESTIONS = 20;

/** Convert the saved, sanitized rich text into plain text for grounded extraction. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<\/(p|div|li|h[1-6]|blockquote|pre|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Accept only the fields requested from the model, never model-supplied source metadata. */
export function parseAiQuestions(value: unknown): AiPracticeQuestion[] {
  const questions = (value as { questions?: unknown } | null)?.questions;
  if (!Array.isArray(questions) || questions.length > MAX_QUESTIONS) {
    throw new Error("Invalid question list");
  }
  return questions.map((item) => {
    const question = item as Record<string, unknown> | null;
    if (!question || typeof question.question !== "string" || !question.question.trim() || question.question.length > 4000) {
      throw new Error("Invalid question");
    }
    if (typeof question.answer !== "string" || question.answer.length > 4000) {
      throw new Error("Invalid answer");
    }
    if (typeof question.sourceExcerpt !== "string" || !question.sourceExcerpt.trim() || question.sourceExcerpt.length > 2000) {
      throw new Error("Invalid source excerpt");
    }
    return {
      question: question.question.trim(),
      answer: question.answer.trim(),
      sourceExcerpt: question.sourceExcerpt.trim(),
    };
  });
}

/** Attach the database-owned provenance to every returned question. */
export function attachQuestionSource(
  questions: AiPracticeQuestion[],
  source: MaterialQuestionSource,
): SourcedPracticeQuestion[] {
  return questions.map((question) => ({
    ...question,
    materialTitle: source.title,
    sourceUrl: source.sourceUrl,
    importedAt: source.importedAt,
  }));
}
