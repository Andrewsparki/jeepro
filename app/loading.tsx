export default function Loading() {
  return (
    <div role="status" className="mx-auto flex min-h-40 max-w-7xl items-center justify-center gap-3 px-5 text-sm text-muted-foreground">
      <span aria-hidden="true" className="workspace-loading-dot size-2 rounded-full bg-accent" />
      Loading…
    </div>
  );
}
