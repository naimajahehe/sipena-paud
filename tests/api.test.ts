/**
 * Menguji API pada server yang sedang berjalan dengan database KOSONG:
 *   BASE_URL=http://localhost:3000 ADMIN_SETUP_CODE=... npm run test:api
 */
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { ALL_INDICATORS } from "../src/lib/instrument";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const CODE = process.env.ADMIN_SETUP_CODE ?? "";
const PASSWORD = "sandi-uji-123";

class Client {
  cookie = "";
  constructor(readonly name: string) {}
  get email() {
    return `${this.name}@contoh.test`;
  }
  async send(method: string, path: string, body?: unknown, origin = BASE) {
    const res = await fetch(BASE + path, {
      method,
      redirect: "manual",
      headers: { "Content-Type": "application/json", Origin: origin, Cookie: this.cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const cookies = res.headers.getSetCookie().map((line) => line.split(";")[0]);
    if (cookies.length > 0) this.cookie = cookies.join("; ");
    const text = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {}
    return { status: res.status, text, json };
  }
  signUp() {
    return this.send("POST", "/api/auth/sign-up/email", {
      email: this.email,
      password: PASSWORD,
      name: this.name,
    });
  }
}

const ani = new Client("ani");
const budi = new Client("budi");
const citra = new Client("citra");
let admin: Client;
let owner: Client;

const allScores = (value: number) =>
  Object.fromEntries(ALL_INDICATORS.map(({ code }) => [code, value]));

async function createEvaluation(client: Client, extra: object = {}) {
  const res = await client.send("POST", "/api/evaluations", {
    satuanPaud: "TK Mawar",
    namaProgram: "Bermain Air",
    tanggalEvaluasi: "2026-12-24",
    scores: allScores(3),
    ...extra,
  });
  assert.equal(res.status, 201, res.text);
  return res.json.item.id as string;
}

before(async () => {
  for (const client of [ani, budi, citra]) {
    const res = await client.signUp();
    assert.equal(res.status, 200, res.text);
    assert.equal(res.json.user.role ?? "evaluator", "evaluator");
  }
});

test("Admin pertama hanya lewat kode, dan hanya satu", async () => {
  assert.equal((await ani.send("GET", "/api/admin/users")).status, 403);
  assert.equal((await ani.send("POST", "/api/admin/claim", { code: "salah" })).status, 403);

  const claims = await Promise.all(
    [ani, budi].map((client) => client.send("POST", "/api/admin/claim", { code: CODE }))
  );
  assert.deepEqual(claims.map((res) => res.status).sort(), [200, 409]);
  [admin, owner] = claims[0].status === 200 ? [ani, budi] : [budi, ani];

  const { users } = (await admin.send("GET", "/api/admin/users")).json;
  assert.equal(users.filter((u: any) => u.role === "admin").length, 1);

  const self = users.find((u: any) => u.role === "admin");
  const demote = await admin.send("PATCH", "/api/admin/users", {
    userId: self.id,
    role: "evaluator",
  });
  assert.equal(demote.status, 400);
});

test("evaluator lain tidak bisa membaca, mengubah, atau menghapus", async () => {
  const path = `/api/evaluations/${await createEvaluation(owner)}`;
  assert.equal((await citra.send("GET", path)).status, 403);
  assert.equal((await citra.send("PATCH", path, { namaProgram: "x" })).status, 403);
  assert.equal((await citra.send("DELETE", path)).status, 403);
  assert.equal((await new Client("tamu").send("GET", path)).status, 401);
});

test("evaluasi tidak bisa selesai tanpa evaluator atau dengan tanggal salah", async () => {
  const path = `/api/evaluations/${await createEvaluation(owner, { namaEvaluator: "" })}`;
  const noEvaluator = await owner.send("PATCH", path, { status: "completed" });
  assert.equal(noEvaluator.status, 400);
  assert.match(noEvaluator.json.error, /nama evaluator/);

  const badDate = await owner.send("PATCH", path, {
    namaEvaluator: "Budi",
    tanggalEvaluasi: "2026-02-30",
    status: "completed",
  });
  assert.equal(badDate.status, 400);
  assert.match(badDate.json.error, /tanggal/);
});

test("evaluasi selesai terkunci sampai dibuka kembali dengan alasan", async () => {
  const id = await createEvaluation(owner);
  const path = `/api/evaluations/${id}`;
  assert.equal((await owner.send("PATCH", path, { status: "completed" })).status, 200);

  for (const client of [owner, admin]) {
    assert.equal((await client.send("PATCH", path, { scores: { P01: 1 } })).status, 409);
  }
  assert.equal((await owner.send("PATCH", path, { recommendation: "Rapikan" })).status, 200);
  assert.equal((await owner.send("PATCH", path, { status: "draft" })).status, 400);

  const reopened = await owner.send("PATCH", path, {
    status: "draft",
    reason: "Skor P01 salah dimasukkan",
  });
  assert.equal(reopened.json.item.status, "draft");
  assert.equal((await owner.send("PATCH", path, { scores: { P01: 1 } })).status, 200);

  const report = await owner.send("GET", `/evaluasi/${id}/laporan`);
  assert.match(report.text, /Skor P01 salah dimasukkan/);
  assert.match(report.text, /114 dari 152 poin/);
});

test("ekspor CSV menetralkan rumus", async () => {
  await createEvaluation(owner, { namaProgram: '=HYPERLINK("http://evil")' });
  assert.equal((await owner.send("GET", "/api/admin/export")).status, 403);
  const csv = await admin.send("GET", "/api/admin/export");
  assert.match(csv.text, /'=HYPERLINK/);
  assert.doesNotMatch(csv.text, /[;"]=HYPERLINK/);
});

test("rekap Admin: pencarian, kategori, dan halaman", async () => {
  for (let i = 0; i < 26; i++) {
    await createEvaluation(citra, { satuanPaud: "TK Banyak_100%" });
  }
  const id = await createEvaluation(citra, { satuanPaud: "TK Istimewa", scores: allScores(4) });
  await citra.send("PATCH", `/api/evaluations/${id}`, { status: "completed" });

  const rowsOf = async (query: string) => {
    const page = await admin.send("GET", `/admin?${query}`);
    assert.equal(page.status, 200);
    return page.text.match(/title="Hapus evaluasi"/g)?.length ?? 0;
  };
  assert.equal(await rowsOf(""), 25);
  assert.equal(await rowsOf("q=banyak_100%25&hal=2"), 1);
  assert.equal(await rowsOf("q=banyakx100"), 0);
  assert.equal(await rowsOf("kategori=A"), 1);
});

test("tautan atur ulang sandi hanya dari Admin dan sekali pakai", async () => {
  const { users } = (await admin.send("GET", "/api/admin/users")).json;
  const userId = users.find((u: any) => u.email === citra.email).id;
  assert.equal((await owner.send("POST", "/api/admin/reset-link", { userId })).status, 403);

  const link = await admin.send("POST", "/api/admin/reset-link", { userId });
  const token = new URL(link.json.path, BASE).searchParams.get("token");
  const guest = new Client("tamu");
  const reset = () =>
    guest.send("POST", "/api/auth/reset-password", { token, newPassword: "sandi-baru-456" });
  assert.equal((await reset()).status, 200);
  assert.equal((await reset()).status, 400);

  const signIn = (password: string) =>
    new Client("citra").send("POST", "/api/auth/sign-in/email", { email: citra.email, password });
  assert.equal((await signIn(PASSWORD)).status, 401);
  assert.equal((await signIn("sandi-baru-456")).status, 200);
});

test("permintaan dari situs vercel.app lain ditolak", async () => {
  const res = await owner.send("POST", "/api/auth/sign-out", {}, "https://evil.vercel.app");
  assert.equal(res.status, 403);
});
