import { Suspense } from "react";
import { SettingsLayout } from "@/features/settings/components/settings-layout";
import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsPage() {
  return (
    <div className="w-full py-2 sm:py-4">
      <Suspense fallback={<Skeleton className="mx-auto h-72 w-full max-w-6xl rounded-3xl" />}>
        <SettingsLayout />
      </Suspense>
    </div>
  );
}
