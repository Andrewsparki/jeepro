import type { Metadata } from "next";
import { constructMetadata } from "@/lib/metadata";
import { DashboardShell } from "@/features/dashboard/components/dashboard-shell";
import { JeePractice } from "@/features/jee/practice";

export const metadata: Metadata = constructMetadata({
  title: "JEE Practice and Mini Mocks",
  description: "Topic practice, timed mini mocks, and mistake review for JEE.",
  noIndex: true,
});

export default function TestsPage() {
  return <DashboardShell><JeePractice /></DashboardShell>;
}
