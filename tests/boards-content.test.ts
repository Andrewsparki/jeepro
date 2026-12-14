import assert from "node:assert/strict";
import test from "node:test";
import katex from "katex";
import { boardSubjects, mathematicsPracticePaper, questionBankHref } from "../features/boards/data/boards";

test("all board chapters have unique links and valid formulas", () => {
  for (const subject of boardSubjects) {
    assert.equal(new Set(subject.chapters.map(({ id }) => id)).size, subject.chapters.length);
    for (const chapter of subject.chapters) {
      assert.ok(chapter.formulas.length > 0, chapter.id);
      for (const [, latex] of chapter.formulas) {
        katex.renderToString(latex, { throwOnError: true, strict: "error" });
      }
    }
  }
});

test("Mathematics question links preserve the original chapter and mark pages", () => {
  const mathematics = boardSubjects.find(({ id }) => id === "mathematics");
  assert.ok(mathematicsPracticePaper);
  const chapters = mathematics?.chapters.filter(({ questions }) => questions) ?? [];
  assert.equal(chapters.length, 12);
  let previousPage = 1;

  for (const [index, { questions }] of chapters.entries()) {
    assert.ok(questions);
    assert.ok(questions.page > previousPage);
    const nextPage = chapters[index + 1]?.questions?.page ?? mathematicsPracticePaper.page;
    for (const section of questions.sections) {
      assert.ok(section.page >= questions.page && section.page < nextPage);
    }
    previousPage = questions.page;
  }

  assert.equal(questionBankHref("mathematics", mathematicsPracticePaper.page), "/dashboard/boards/files/mathematics#page=230");
});
