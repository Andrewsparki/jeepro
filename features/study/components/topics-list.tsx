"use client";

import { TopicItem } from "./topic-item";
import type { Topic } from "@/features/syllabus/services/syllabus";

export function TopicsList({ topics }: { topics: Topic[] }) {
  const mastered = topics.filter((topic) => topic.status === "Mastered").length;

  return (
    <section aria-labelledby="chapter-topics">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border pb-3">
        <h2 id="chapter-topics" className="app-section-title">Chapter topics</h2>
        {topics.length > 0 && <span className="app-copy">{mastered} of {topics.length} mastered</span>}
      </div>
      {topics.length > 0 ? topics.map((topic, index) => (
        <TopicItem key={topic.id} topic={topic} index={index} />
      )) : <p className="app-copy py-4">There are no topics listed for this chapter.</p>}
    </section>
  );
}
