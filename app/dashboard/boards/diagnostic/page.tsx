import bank from "@/features/boards/data/mathematics-practice.json";
import { boardSubjects } from "@/features/boards/data/boards";
import { Diagnostic } from "@/features/boards/diagnostic";

const answerKey = {
  MMC03: ["C", "On the nonnegative domain, squaring is strictly increasing. Every y ≥ 1 has the preimage √(y − 1)."],
  MMC06: ["D", "Cosine has the same value at 7π/6 and 5π/6. The latter lies in the principal range [0, π]."],
  MMC13: ["C", "BA multiplies a 3×2 matrix by a 2×3 matrix, so the result is 3×3."],
  MMC19: ["D", "Scaling each of the three rows by −2 multiplies the determinant by (−2)³. Multiply −8 by −2 to get 16."],
  S27Q07: ["A", "Let θ = cos⁻¹x. Since 0 < θ < π/2, cos⁻¹(2x² − 1) = cos⁻¹(cos 2θ) = 2θ. The derivative with respect to θ is 2."],
  MMC33: ["B", "The derivative is negative for x < 3 except at the isolated point x = 1, so the function is strictly decreasing throughout (−∞, 3)."],
  MMC39: ["C", "The odd term x³ integrates to zero over [−2, 2]. The other term has antiderivative x³, giving 8 − (−8) = 16."],
  MMC46: ["B", "The curves meet at 0 and 2. Between those points, the line is above the parabola, so integrate 2x − x²."],
  MMC50: ["B", "The highest derivative is y″, which gives order 2. Its exponent is 3, so the degree is 3."],
  MMC55: ["A", "The magnitude is √(4 + 4 + 1) = 3. Divide each component by 3."],
  MMC60: ["C", "Equate each fraction to t. The coefficients of t in x, y, and z are 2, −4, and −3."],
  S27Q16: ["D", "Independence lets you multiply the three probabilities. (1/5)³ = 1/125."],
} as const;

export default function DiagnosticPage() {
  const groups: Record<string, string[]> = bank.groups;
  const math = boardSubjects.find(({ id }) => id === "mathematics");
  const items = (math?.chapters ?? []).flatMap(({ id, title }) => {
    const questionId = (Object.keys(answerKey) as Array<keyof typeof answerKey>)
      .find((key) => groups[id]?.includes(key));
    if (!questionId) return [];
    const [answer, explanation] = answerKey[questionId];
    const lines = bank.records[questionId].text.split("\n");
    const firstOption = lines.findIndex((line) => line.startsWith("(A) "));
    if (firstOption < 0) return [];
    return [{
      chapter: id,
      title,
      prompt: lines.slice(0, firstOption).join("\n"),
      options: lines.slice(firstOption),
      answer,
      explanation,
    }];
  });

  return <Diagnostic items={items} />;
}
