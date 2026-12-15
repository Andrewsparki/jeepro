import { boardSubjects } from "@/features/boards/data/boards";
import { getChapterGuide } from "../data/chapter-guide";
import type { Formula } from "./formulas";

const boardMatches: Record<string, string[]> = {
  electrostatics: ["electric-charges-and-fields", "electrostatic-potential-and-capacitance"],
  "magnetic-effects-of-current-magnetism": ["moving-charges-and-magnetism", "magnetism-and-matter"],
  "emi-ac": ["electromagnetic-induction", "alternating-current"],
  optics: ["ray-optics-and-optical-instruments", "wave-optics"],
  "dual-nature": ["dual-nature-of-radiation-and-matter"],
  "electronic-devices": ["semiconductor-electronics"],
  "redox-reactions-and-electrochemistry": ["electrochemistry"],
  "organic-compounds-containing-halogens": ["haloalkanes-and-haloarenes"],
  "organic-compounds-containing-oxygen": ["alcohols-phenols-and-ethers", "aldehydes-ketones-and-carboxylic-acids"],
  "organic-compounds-containing-nitrogen": ["amines"],
  relations: ["relations-and-functions"],
  continuity: ["continuity-and-differentiability"],
  differentiability: ["continuity-and-differentiability", "applications-of-derivatives"],
  integral: ["integrals", "applications-of-integrals"],
  "3d": ["three-dimensional-geometry"],
  vector: ["vector-algebra"],
};

export function getChapterReferenceFormulas(chapterId: string): Formula[] {
  const subject = boardSubjects.find(({ id }) => chapterId.startsWith(id + "-"));
  const slug = subject ? chapterId.slice(subject.id.length + 1) : chapterId;
  const guide = getChapterGuide(slug);
  const related = new Set(boardMatches[slug] ?? [slug]);
  const formulas: Formula[] = guide ? [{
    id: "jee-reference-" + slug,
    chapterId, title: "Key chapter result", formula: guide.formula,
    description: guide.note, variables: [], difficulty: "Medium",
    tags: ["Chapter guide"], isOfficial: true,
  }] : [];

  for (const chapter of subject?.chapters ?? []) {
    if (!related.has(chapter.id)) continue;
    chapter.formulas.forEach(([title, formula, note], index) => {
      formulas.push({
        id: "boards-reference-" + slug + "-" + chapter.id + "-" + index,
        chapterId, title, formula, description: note ?? "",
        variables: [], difficulty: "Medium", tags: ["CBSE reference"], isOfficial: true,
      });
    });
  }
  return formulas;
}
