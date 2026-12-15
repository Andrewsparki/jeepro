// Refreshes run serially. If a save happens during a read, read again after it
// finishes so the save cannot be hidden by a response that started earlier.
export function createRefreshQueue(refresh: () => Promise<void>) {
  let running: Promise<void> | undefined;
  let pending = false;

  return function requestRefresh(): Promise<void> {
    pending = true;
    if (!running) {
      running = Promise.resolve().then(async () => {
        try {
          while (pending) {
            pending = false;
            await refresh();
          }
        } finally {
          running = undefined;
        }
      });
    }
    return running;
  };
}
