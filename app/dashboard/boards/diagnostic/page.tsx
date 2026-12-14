import bank from "@/features/boards/data/mathematics-practice.json";
import { boardSubjects } from "@/features/boards/data/boards";
import { Diagnostic } from "@/features/boards/diagnostic";

export default function DiagnosticPage() {
  const records = bank.records as Record<string, (typeof bank.records)[keyof typeof bank.records]>;
  const groups: Record<string, string[]> = bank.groups;
  const math = boardSubjects.find(({ id }) => id === "mathematics");
  const items = (math?.chapters ?? []).flatMap(({ id, title }) => {
    const question = groups[id]?.map((key) => records[key]).find((item) =>
      item?.marks === 1 && item.parts.length > 0 && item.parts.every((part) => part.text.trim() && !("image" in part)));
    return question ? [{ chapter: id, title, question }] : [];
  });

  return <Diagnostic items={items} />;
}
