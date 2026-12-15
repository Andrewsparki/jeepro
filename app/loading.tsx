import { CinematicPreloader } from "@/components/ui/cinematic-preloader";

export default function Loading() {
  return (
    <div className="fixed inset-0 z-[9998]">
      <CinematicPreloader visible />
    </div>
  );
}
