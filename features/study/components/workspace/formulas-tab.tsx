"use client";

import { useState, useEffect } from "react";
import { Search, Plus, SlidersHorizontal } from "lucide-react";
import { Formula, searchFormulas, deleteCustomFormula } from "@/features/study/services/formulas";
import { Chapter, Subject } from "@/features/syllabus/services/syllabus";
import { FormulaCard } from "./components/formula-card";
import { AddFormulaDialog } from "./components/add-formula-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

interface FormulasTabProps {
  chapter: Chapter;
  subject?: Subject;
}

type DifficultyFilter = "All" | "Easy" | "Medium" | "Hard";
type SourceFilter = "All" | "Official" | "Custom";

export function FormulasTab({ chapter, subject }: FormulasTabProps) {
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("All");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("All");
  const [selectedTopicId, setSelectedTopicId] = useState<string>("All");
  const [formulas, setFormulas] = useState<Formula[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const [revision, setRevision] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const filterCount = Number(difficulty !== "All") + Number(sourceFilter !== "All") + Number(selectedTopicId !== "All");

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setLoadError(false);
      try {
        const results = await searchFormulas(
          query, chapter.id, selectedTopicId === "All" ? undefined : selectedTopicId, difficulty, sourceFilter
        );
        if (!cancelled) setFormulas(results);
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, query ? 250 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, chapter.id, selectedTopicId, difficulty, sourceFilter, revision]);

  const reload = () => setRevision((value) => value + 1);

  const handleDeleteCustomFormula = async (id: string) => {
    try {
      await deleteCustomFormula(id, chapter.id);
      toast.success("Custom formula deleted.");
      reload();
    } catch {
      toast.error("Couldn’t delete the formula. Try again.");
    }
  };

  function resetFilters() {
    setQuery("");
    setDifficulty("All");
    setSourceFilter("All");
    setSelectedTopicId("All");
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 pb-8">
      <section aria-label="Formula search and filters" className="space-y-3 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Search formulas</span>
            <span className="relative block">
              <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" placeholder="Search formulas" value={query}
                onChange={(event) => setQuery(event.target.value)} className="h-10 pl-9" />
            </span>
          </label>
          <Button type="button" onClick={() => setIsAddDialogOpen(true)} variant="outline" className="h-10"><Plus aria-hidden /> Add formula</Button>
        </div>
        <details>
          <summary className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-surface-hover hover:text-foreground">
            <SlidersHorizontal aria-hidden className="size-4" /> Filters{filterCount > 0 && ` (${filterCount})`}
          </summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            <label className="grid min-w-0 gap-1 text-sm">
              Difficulty
              <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as DifficultyFilter)}
                className="h-10 min-w-0 rounded-lg border border-border bg-background px-3">
                <option value="All">All difficulties</option>
                <option>Easy</option><option>Medium</option><option>Hard</option>
              </select>
            </label>
            <label className="grid min-w-0 gap-1 text-sm">
              Source
              <select value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value as SourceFilter)}
                className="h-10 min-w-0 rounded-lg border border-border bg-background px-3">
                <option value="All">All sources</option>
                <option value="Official">Reference formulas</option>
                <option value="Custom">My formulas</option>
              </select>
            </label>
            {!!chapter.topics?.length && <label className="grid min-w-0 gap-1 text-sm">
              Topic
              <select value={selectedTopicId} onChange={(event) => setSelectedTopicId(event.target.value)}
                className="h-10 min-w-0 rounded-lg border border-border bg-background px-3">
                <option value="All">All topics ({chapter.topics.length})</option>
                {chapter.topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.title}</option>)}
              </select>
            </label>}
          </div>
        </details>
      </section>

      <div aria-busy={isLoading} className="space-y-4">
        {isLoading ? (
          Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="app-panel app-panel-padding space-y-4">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="mx-auto h-10 w-1/2" />
            </div>
          ))
        ) : loadError ? (
          <div role="alert" className="space-y-2 py-5">
            <p>Couldn’t load formulas.</p>
            <Button type="button" variant="outline" onClick={reload}>Try again</Button>
          </div>
        ) : formulas.length === 0 ? (
          <div className="space-y-2 py-5">
            <p>{query || filterCount ? "No formulas match your search." : "There are no formulas for this chapter yet."}</p>
            {(query || filterCount > 0) && <Button type="button" variant="outline" onClick={resetFilters}>Clear search and filters</Button>}
          </div>
        ) : formulas.map((formula) => (
          <FormulaCard key={formula.id} formula={formula} onDelete={handleDeleteCustomFormula} />
        ))}
      </div>

      <AddFormulaDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        chapterId={chapter.id}
        subjectId={subject?.id || "physics"}
        topics={chapter.topics}
        onFormulaCreated={reload}
      />
    </div>
  );
}
