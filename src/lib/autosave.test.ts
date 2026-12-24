import assert from "node:assert/strict";
import { test } from "node:test";
import { AutosaveQueue, type SaveResult } from "./autosave";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test("penyimpanan yang lambat tidak menimpa isian yang lebih baru", async () => {
  const stored: string[] = [];
  let first = true;
  const queue = new AutosaveQueue<string>(async (value) => {
    if (first) {
      first = false;
      await wait(60);
    }
    stored.push(value);
    return { ok: true };
  }, 5);

  queue.edit("lama");
  await wait(20);
  queue.edit("baru");
  assert.equal(await queue.flush(), true);
  assert.deepEqual(stored, ["lama", "baru"]);
  assert.equal(queue.snapshot.status, "saved");
});

test("isian yang belum terkirim tidak berstatus tersimpan", async () => {
  const queue = new AutosaveQueue<string>(async () => ({ ok: true }), 5);
  queue.edit("a");
  assert.equal(queue.snapshot.status, "pending");
  await wait(20);
  assert.equal(queue.snapshot.status, "saved");
});

test("kegagalan dilaporkan, lalu dicoba ulang otomatis", async () => {
  let online = false;
  const queue = new AutosaveQueue<string>(
    async (): Promise<SaveResult> => {
      if (!online) throw new Error("putus");
      return { ok: true };
    },
    5,
    20
  );
  queue.edit("a");
  assert.equal(await queue.flush(), false);
  assert.equal(queue.snapshot.status, "error");
  assert.equal(queue.isDirty, true);
  online = true;
  await wait(40);
  assert.equal(queue.snapshot.status, "saved");
});

test("penolakan validasi tidak dicoba ulang terus-menerus", async () => {
  let calls = 0;
  const queue = new AutosaveQueue<string>(
    async () => {
      calls++;
      return { ok: false, error: "wajib diisi", retryable: false };
    },
    5,
    5
  );
  queue.edit("a");
  await queue.flush();
  await wait(40);
  assert.equal(calls, 1);
  assert.equal(queue.snapshot.error, "wajib diisi");
});
