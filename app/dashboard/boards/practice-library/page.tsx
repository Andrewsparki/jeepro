import bank from "@/features/boards/data/mathematics-practice.json";
import { PracticeLibrary } from "@/features/boards/study-tools";

export default function PracticeLibraryPage() {
  return <PracticeLibrary questions={Object.values(bank.records)} chapters={bank.groups} />;
}
