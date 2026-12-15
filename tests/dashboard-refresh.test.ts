import test from "node:test";
import assert from "node:assert/strict";
import { createRefreshQueue } from "../features/dashboard/services/refresh-queue";

test("a save during a dashboard read is picked up without overlapping reads", async () => {
  let finishFirstRead!: () => void;
  let beginFirstRead!: () => void;
  const firstRead = new Promise<void>((resolve) => { finishFirstRead = resolve; });
  const started = new Promise<void>((resolve) => { beginFirstRead = resolve; });
  let serverValue = "old";
  let calls = 0;
  const displayed: string[] = [];
  const request = createRefreshQueue(async () => {
    const value = serverValue;
    calls++;
    if (calls === 1) {
      beginFirstRead();
      await firstRead;
    }
    displayed.push(value);
  });

  const first = request();
  await started;
  serverValue = "saved";
  const second = request();
  const third = request();
  assert.equal(calls, 1);
  finishFirstRead();
  await Promise.all([first, second, third]);
  assert.deepEqual(displayed, ["old", "saved"]);
  assert.equal(calls, 2);
});

test("the queue can run again after a failed read", async () => {
  let calls = 0;
  const request = createRefreshQueue(async () => {
    if (++calls === 1) throw new Error("offline");
  });
  await assert.rejects(request(), /offline/);
  await request();
  assert.equal(calls, 2);
});
