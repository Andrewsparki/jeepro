import { chemistryFormulas } from "./chemistry";
import { mathematicsFormulas } from "./mathematics";
import { physicsFormulas } from "./physics";
import mathematicsQuestions from "./mathematics-questions.json";

export type Formula = readonly [label: string, latex: string, note?: string];

interface QuestionSection {
  label: string;
  page: number;
}

interface QuestionBankChapter extends QuestionSection {
  sections: QuestionSection[];
  document: string;
}

interface BoardChapter {
  id: string;
  title: string;
  formulas: readonly Formula[];
  questions?: QuestionBankChapter;
}

const officialSyllabus = "https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart2/";

function chapterTitle(id: string) {
  return id.split("-").map((word, i) => {
    if (i > 0 && (word === "and" || word === "of")) return word;
    return word.charAt(0).toUpperCase() + word.slice(1);
  }).join(" ");
}

function makeChapters(formulas: Record<string, readonly Formula[]>): BoardChapter[] {
  return Object.entries(formulas).map(([id, entries]) => ({
    id,
    title: id === "d-and-f-block-elements" ? "d- and f-Block Elements" : chapterTitle(id),
    formulas: entries,
  }));
}

export const boardSubjects = [
  {
    id: "physics",
    title: "Physics",
    syllabus: officialSyllabus + "Physics_SecP2_2026-27.pdf",
    chapters: makeChapters(physicsFormulas),
  },
  {
    id: "chemistry",
    title: "Chemistry",
    syllabus: officialSyllabus + "Chemistry_SecP2_2026-27.pdf",
    chapters: makeChapters(chemistryFormulas),
  },
  {
    id: "mathematics",
    title: "Mathematics",
    syllabus: officialSyllabus + "Maths_SecP2_2026-27.pdf",
    chapters: makeChapters(mathematicsFormulas).map((chapter) => {
      const bankChapter = mathematicsQuestions.find(({ id }) => id === chapter.id);
      return bankChapter
        ? {
            ...chapter,
            title: bankChapter.title,
            questions: { label: "Chapter questions", page: bankChapter.page, sections: bankChapter.sections, document: "mathematics" },
          }
        : chapter;
    }),
  },
] as const;

export const mathematicsPracticePaper = mathematicsQuestions.find(({ id }) => id === "timed-practice-paper");

export function questionBankHref(document: string, page: number) {
  return "/dashboard/boards/files/" + document + "#page=" + page;
}
