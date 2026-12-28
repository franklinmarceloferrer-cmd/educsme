import { useState } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { ExternalLink, ListChecks, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface SourcedPracticeQuestion {
  question: string;
  answer: string;
  sourceExcerpt: string;
  materialTitle: string;
  sourceUrl: string;
  importedAt: string;
}

async function functionErrorMessage(error: unknown): Promise<string | undefined> {
  if (error instanceof FunctionsHttpError) {
    const body = await error.context.json().catch(() => null) as { error?: string } | null;
    return body?.error;
  }
  return error instanceof Error ? error.message : undefined;
}

export function MaterialPracticeQuestions({ materialId, materialTitle, className }: {
  materialId: string;
  materialTitle: string;
  className?: string;
}) {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<SourcedPracticeQuestion[]>([]);

  const extract = async () => {
    setOpen(true);
    setLoading(true);
    setError(null);
    setQuestions([]);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("extract-material-questions", {
        body: { materialId },
      });
      if (invokeError) throw invokeError;
      const result = data?.questions;
      if (!Array.isArray(result)) throw new Error("Invalid question response");
      setQuestions(result as SourcedPracticeQuestion[]);
    } catch (cause) {
      setError(await functionErrorMessage(cause) ?? t("gcse.questions.failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button type="button" variant="outline" size="sm" className={className} onClick={extract} disabled={loading}>
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ListChecks className="mr-2 h-4 w-4" />}
        {t(loading ? "gcse.questions.extracting" : "gcse.questions.extract")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("gcse.questions.title")}</DialogTitle>
            <DialogDescription>{materialTitle}</DialogDescription>
          </DialogHeader>

          {loading && (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              {t("gcse.questions.extracting")}
            </div>
          )}
          {error && (
            <div className="space-y-3" role="alert">
              <p className="text-sm text-destructive">{error}</p>
              <Button type="button" variant="outline" size="sm" onClick={extract}>{t("gcse.questions.retry")}</Button>
            </div>
          )}
          {!loading && !error && questions.length === 0 && (
            <p className="py-6 text-sm text-muted-foreground">{t("gcse.questions.empty")}</p>
          )}

          <div className="space-y-4">
            {questions.map((question, index) => (
              <article key={`${index}-${question.question}`} className="space-y-3 rounded-md border p-4">
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">{index + 1}</Badge>
                  <p className="min-w-0 flex-1 whitespace-pre-wrap text-sm font-medium">{question.question}</p>
                </div>
                {question.answer && (
                  <details className="text-sm">
                    <summary className="cursor-pointer font-medium">{t("gcse.questions.showAnswer")}</summary>
                    <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{question.answer}</p>
                  </details>
                )}
                {question.sourceExcerpt && (
                  <blockquote className="border-l-2 pl-3 text-xs italic text-muted-foreground">
                    {question.sourceExcerpt}
                  </blockquote>
                )}
                <p className="break-words text-xs text-muted-foreground">
                  {t("gcse.import.source")}:{" "}
                  <a href={question.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                    {question.sourceUrl}<ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                  {" · "}{t("gcse.import.date")}: {new Date(question.importedAt).toLocaleDateString(language === "pt" ? "pt-PT" : "en-GB")}
                </p>
              </article>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
