// Edge Functions 單元測試：以假的資料庫、Auth、OpenAI 取代真實服務，只測函式內的檢查邏輯。
// 執行：HB_TEST=1 deno test --allow-env supabase/tests/functions.test.ts
import { assert, assertEquals } from "jsr:@std/assert@1";
import * as roster from "../functions/roster/index.ts";
import * as login from "../functions/student-login/index.ts";
import * as ai from "../functions/ai/index.ts";

const PEPPER = "x".repeat(40);
const CLASS_A = "00000000-0000-4000-8000-00000000000a";
const CLASS_B = "00000000-0000-4000-8000-00000000000b";
const post = (body: unknown, token?: string, extra: Record<string, string> = {}) =>
  new Request("http://x/", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extra } });

// 一個簡單的次數限制器（模擬 rate_take）
function limiter() {
  const m = new Map<string, number>();
  return {
    take: async (k: string, s: string, _secs: number, max: number) => { const key = k + ":" + s; const n = m.get(key) || 0; if (n >= max) return false; m.set(key, n + 1); return true; },
    clear: async (k: string, s: string) => { m.delete(k + ":" + s); },
  };
}

// ---------- roster ----------
function rosterDeps(over: Partial<roster.Deps> = {}) {
  const users: Record<string, { id: string; role: string }> = {
    "tok-admin": { id: "u-admin", role: "admin" }, "tok-ta": { id: "u-ta", role: "teacher" },
    "tok-tb": { id: "u-tb", role: "teacher" }, "tok-stu": { id: "u-stu", role: "student" }, "tok-norole": { id: "u-x", role: "" },
  };
  const created: Array<{ email: string; password: string; meta: Record<string, string> }> = [];
  const passwords: Record<string, string> = {};
  const lim = limiter();
  const deps: roster.Deps = {
    pepper: PEPPER,
    getUser: async (t) => users[t] ? { id: users[t].id } : null,
    getRole: async (id) => Object.values(users).find((u) => u.id === id)?.role || null,
    getClass: async (id) => id === CLASS_A ? { id, code: "ABC123", teacher_id: "u-ta" } : id === CLASS_B ? { id, code: "XYZ789", teacher_id: "u-tb" } : null,
    studentNos: async () => ["01", "02"],
    findStudent: async (cid, no) => cid === CLASS_A && no === "01" ? { id: "s-a01", student_no: "01" } : null,
    maxTeacherNo: async () => 10,
    createUser: async (u) => { created.push(u); return null; },
    setPassword: async (id, pw) => { passwords[id] = pw; return null; },
    rateTake: lim.take,
    ...over,
  };
  return { deps, created, passwords };
}

Deno.test("roster：沒有登入一律拒絕（含批次建立教師）", async () => {
  const { deps } = rosterDeps();
  for (const action of ["teachers", "students", "reset_pin"]) {
    assertEquals((await roster.handle(post({ action, class_id: CLASS_A }), deps)).status, 401);
    assertEquals((await roster.handle(post({ action, class_id: CLASS_A }, "tok-bad"), deps)).status, 401);
  }
});

Deno.test("roster：批次建立教師只限資料庫角色為 admin", async () => {
  const { deps, created } = rosterDeps();
  assertEquals((await roster.handle(post({ action: "teachers", count: 3 }, "tok-ta"), deps)).status, 403);
  assertEquals((await roster.handle(post({ action: "teachers", count: 3 }, "tok-stu"), deps)).status, 403);
  assertEquals(created.length, 0);
  const r = await roster.handle(post({ action: "teachers", count: 3 }, "tok-admin"), deps);
  assertEquals(r.status, 200);
  const j = await r.json();
  assertEquals(j.teachers.map((t: { email: string }) => t.email), ["teacher11@pilot.test", "teacher12@pilot.test", "teacher13@pilot.test"]);
  assert(created.every((c) => c.meta.role === "teacher"), "新帳號一律是教師，不會是管理員");
});

Deno.test("roster：共用密碼標頭不能取代登入", async () => {
  const { deps } = rosterDeps();
  const r = await roster.handle(post({ action: "teachers" }, undefined, { "x-admin-secret": "anything" }), deps);
  assertEquals(r.status, 401);
});

Deno.test("roster：批次建立教師有次數限制", async () => {
  const { deps } = rosterDeps();
  for (let i = 0; i < roster.LIMITS.teachersBatch.max; i++) assertEquals((await roster.handle(post({ action: "teachers", count: 1 }, "tok-admin"), deps)).status, 200);
  assertEquals((await roster.handle(post({ action: "teachers", count: 1 }, "tok-admin"), deps)).status, 429);
});

Deno.test("roster：學生、無角色帳號不能管理班級", async () => {
  const { deps } = rosterDeps();
  assertEquals((await roster.handle(post({ action: "students", class_id: CLASS_A }, "tok-stu"), deps)).status, 403);
  assertEquals((await roster.handle(post({ action: "students", class_id: CLASS_A }, "tok-norole"), deps)).status, 403);
});

Deno.test("roster：教師不能管理別人的班級（跨班）", async () => {
  const { deps, created, passwords } = rosterDeps();
  assertEquals((await roster.handle(post({ action: "students", class_id: CLASS_B, count: 2 }, "tok-ta"), deps)).status, 403);
  assertEquals((await roster.handle(post({ action: "reset_pin", class_id: CLASS_A, student_no: "01" }, "tok-tb"), deps)).status, 403);
  assertEquals((await roster.handle(post({ action: "students", class_id: "not-a-uuid" }, "tok-ta"), deps)).status, 400);
  assertEquals(created.length, 0); assertEquals(Object.keys(passwords).length, 0);
});

Deno.test("roster：建立學生帳號接續學號，密碼由伺服器密鑰推導", async () => {
  const { deps, created } = rosterDeps();
  const r = await roster.handle(post({ action: "students", class_id: CLASS_A, count: 2 }, "tok-ta"), deps);
  assertEquals(r.status, 200);
  const j = await r.json();
  assertEquals(j.students.map((s: { no: string }) => s.no), ["03", "04"]);
  assertEquals(created[0].email, "s-abc123-03@students.pilot.test");
  assertEquals(created[0].password, await roster.studentPass(PEPPER, "ABC123", "03", j.students[0].pin));
  assert(!created[0].password.includes(j.students[0].pin), "密碼不含 PIN 明碼");
  assertEquals(created[0].meta.role, "student");
});

Deno.test("roster：PIN 重設有每位學生與每位教師的次數限制", async () => {
  const { deps } = rosterDeps();
  for (let i = 0; i < roster.LIMITS.resetStudent.max; i++) assertEquals((await roster.handle(post({ action: "reset_pin", class_id: CLASS_A, student_no: "01" }, "tok-ta"), deps)).status, 200);
  assertEquals((await roster.handle(post({ action: "reset_pin", class_id: CLASS_A, student_no: "01" }, "tok-ta"), deps)).status, 429);
  const t = rosterDeps(); let last = 0;
  t.deps.findStudent = async (_c, no) => ({ id: "s-" + no + Math.random(), student_no: no });
  for (let i = 0; i <= roster.LIMITS.resetTeacher.max; i++) last = (await roster.handle(post({ action: "reset_pin", class_id: CLASS_A, student_no: "01" }, "tok-ta"), t.deps)).status;
  assertEquals(last, 429);
});

Deno.test("roster：資料庫錯誤或缺少 pepper 時拒絕", async () => {
  const { deps } = rosterDeps({ getRole: () => Promise.reject(new Error("db down")) });
  const r = await roster.handle(post({ action: "students", class_id: CLASS_A }, "tok-ta"), deps);
  assertEquals(r.status, 500);
  assert(!(await r.text()).includes("db down"), "不回傳內部錯誤");
  assertEquals((await roster.handle(post({ action: "students", class_id: CLASS_A }, "tok-ta"), rosterDeps({ pepper: "short" }).deps)).status, 500);
  assertEquals((await roster.handle(post({ action: "students", class_id: CLASS_A }, "tok-ta"), rosterDeps({ rateTake: () => Promise.reject(new Error("x")) }).deps)).status, 500);
  assertEquals((await roster.handle(post("x".repeat(roster.MAX_BODY + 1), "tok-ta"), deps)).status, 413);
});

// ---------- student-login ----------
async function loginDeps() {
  const lim = limiter();
  const good = await login.studentPass(PEPPER, "ABC123", "01", "1234");
  let signIns = 0;
  const deps: login.Deps = {
    pepper: PEPPER, rateTake: lim.take, rateClear: lim.clear,
    signIn: async (email, pw) => { signIns++; return email === "s-abc123-01@students.pilot.test" && pw === good ? { access_token: "a", refresh_token: "r", expires_in: 3600 } : null; },
  };
  return { deps, count: () => signIns };
}
const ip = (n: string) => ({ "x-forwarded-for": n });

Deno.test("student-login：正確登入取得 session；錯誤 PIN 一律相同訊息", async () => {
  const { deps } = await loginDeps();
  const ok = await login.handle(post({ code: "abc123", no: "1", pin: "1234" }, undefined, ip("1.1.1.1")), deps);
  assertEquals(ok.status, 200); assertEquals((await ok.json()).access_token, "a");
  const bad = await login.handle(post({ code: "ABC123", no: "01", pin: "0000" }, undefined, ip("1.1.1.1")), deps);
  assertEquals(bad.status, 401);
  const nouser = await login.handle(post({ code: "ZZZ999", no: "01", pin: "1234" }, undefined, ip("1.1.1.1")), deps);
  assertEquals((await bad.json()).message, (await nouser.json()).message);
});

Deno.test("student-login：同一帳號錯誤太多次會鎖 15 分鐘，換 IP 也一樣", async () => {
  const { deps, count } = await loginDeps();
  for (let i = 0; i < login.LIMITS.account.max; i++) assertEquals((await login.handle(post({ code: "ABC123", no: "01", pin: String(1000 + i) }, undefined, ip("2.2.2." + i)), deps)).status, 401);
  const locked = await login.handle(post({ code: "ABC123", no: "01", pin: "1234" }, undefined, ip("9.9.9.9")), deps);
  assertEquals(locked.status, 429, "即使 PIN 正確也被擋");
  assertEquals(count(), login.LIMITS.account.max, "鎖定後不再呼叫 Auth");
});

Deno.test("student-login：同一 IP 嘗試太多次會被擋", async () => {
  const { deps } = await loginDeps();
  let last = 0;
  for (let i = 0; i <= login.LIMITS.ip.max; i++) last = (await login.handle(post({ code: "ABC123", no: String(i % 99 + 1), pin: "0000" }, undefined, ip("3.3.3.3")), deps)).status;
  assertEquals(last, 429);
});

Deno.test("student-login：登入成功後帳號計數歸零", async () => {
  const { deps } = await loginDeps();
  for (let i = 0; i < login.LIMITS.account.max - 1; i++) await login.handle(post({ code: "ABC123", no: "01", pin: "0000" }, undefined, ip("4.4.4." + i)), deps);
  assertEquals((await login.handle(post({ code: "ABC123", no: "01", pin: "1234" }, undefined, ip("4.4.4.9")), deps)).status, 200);
  for (let i = 0; i < login.LIMITS.account.max - 1; i++) assertEquals((await login.handle(post({ code: "ABC123", no: "01", pin: "0000" }, undefined, ip("5.5.5." + i)), deps)).status, 401);
});

Deno.test("student-login：格式錯誤、過大請求、限制器故障都拒絕", async () => {
  const { deps } = await loginDeps();
  assertEquals((await login.handle(post({ code: "ABC", no: "01", pin: "1234" }), deps)).status, 401);
  assertEquals((await login.handle(post({ code: "ABC123", no: "01", pin: "12345" }), deps)).status, 401);
  assertEquals((await login.handle(post("x".repeat(login.MAX_BODY + 1)), deps)).status, 413);
  const broken = { ...deps, rateTake: () => Promise.reject(new Error("db")) };
  assertEquals((await login.handle(post({ code: "ABC123", no: "01", pin: "1234" }), broken)).status, 500);
});

// ---------- ai ----------
function aiDeps(over: Partial<ai.Deps> = {}) {
  const usage: Array<{ id: number; uid: string; status: string }> = [];
  const calls: unknown[] = [];
  const roles: Record<string, string> = { "tok-t": "teacher", "tok-s": "student", "tok-none": "" };
  const deps: ai.Deps = {
    openaiKey: "k", model: "m", userLimit: 3, globalLimit: 5,
    getUser: async (t) => t in roles ? { id: "u-" + t } : null,
    getRole: async (id) => roles[id.replace("u-", "")] || null,
    reserve: async (uid, _k, ul, gl) => {
      // 模擬資料庫交易：檢查與寫入之間沒有其他請求插入
      const live = usage.filter((u) => u.status !== "failed");
      if (live.length >= gl) throw new Error("quota_global");
      if (live.filter((u) => u.uid === uid).length >= ul) throw new Error("quota_user");
      const id = usage.length + 1; usage.push({ id, uid, status: "reserved" }); return id;
    },
    finish: async (id, _t, ok) => { const u = usage.find((x) => x.id === id)!; u.status = ok ? "done" : "failed"; },
    openai: async (p) => { calls.push(p); return { ok: true, status: 200, body: { choices: [{ message: { content: "{}" }, finish_reason: "stop" }], usage: { total_tokens: 10 } } }; },
    ...over,
  };
  return { deps, usage, calls };
}
const aiReq = (b: Record<string, unknown>, tok?: string) => post({ task: "lesson", prompt: "請設計", ...b }, tok);

Deno.test("ai：缺少身分或角色一律拒絕，且不呼叫 OpenAI", async () => {
  const { deps, calls } = aiDeps();
  assertEquals((await ai.handle(aiReq({}), deps)).status, 401);
  assertEquals((await ai.handle(aiReq({}, "tok-bad"), deps)).status, 401);
  assertEquals((await ai.handle(aiReq({}, "tok-none"), deps)).status, 403);
  assertEquals((await ai.handle(aiReq({}, "tok-t"), aiDeps({ getRole: () => Promise.reject(new Error("db")) }).deps)).status, 500);
  assertEquals(calls.length, 0);
});

Deno.test("ai：學生只能用 qa，提示長度較短，不能附檔", async () => {
  const { deps } = aiDeps();
  assertEquals((await ai.handle(aiReq({ task: "lesson" }, "tok-s"), deps)).status, 403);
  assertEquals((await ai.handle(aiReq({ task: "qa" }, "tok-s"), deps)).status, 200);
  assertEquals((await ai.handle(aiReq({ task: "qa", prompt: "字".repeat(ai.MAX_PROMPT.student + 1) }, "tok-s"), deps)).status, 400);
  assertEquals((await ai.handle(aiReq({ task: "qa", files: [{ type: "image/png", data: "AAAA" }] }, "tok-s"), deps)).status, 400);
  assertEquals((await ai.handle(aiReq({ task: "hack" }, "tok-t"), deps)).status, 400);
});

Deno.test("ai：限制請求大小、檔案數量與類型，並設定輸出上限", async () => {
  const { deps, calls } = aiDeps({ userLimit: 100, globalLimit: 100 });
  const f = (type: string, data = "AAAA") => ({ type, data });
  assertEquals((await ai.handle(aiReq({ task: "ocr", files: Array(ai.MAX_FILES + 1).fill(f("image/png")) }, "tok-t"), deps)).status, 400);
  assertEquals((await ai.handle(aiReq({ task: "ocr", files: [f("text/html")] }, "tok-t"), deps)).status, 400);
  assertEquals((await ai.handle(aiReq({ task: "ocr", files: [f("image/png", "A".repeat(ai.MAX_FILE_B64 + 4))] }, "tok-t"), deps)).status, 400);
  assertEquals((await ai.handle(aiReq({ task: "ocr", files: [f("image/png", "<script>")] }, "tok-t"), deps)).status, 400);
  const big = new Request("http://x/", { method: "POST", body: "{}", headers: { Authorization: "Bearer tok-t", "content-length": String(ai.MAX_BODY + 1) } });
  assertEquals((await ai.handle(big, deps)).status, 413);
  assertEquals((await ai.handle(aiReq({ prompt: "字".repeat(ai.MAX_PROMPT.teacher + 1) }, "tok-t"), deps)).status, 400);
  assertEquals(calls.length, 0, "以上都在呼叫 OpenAI 前被擋下");
  assertEquals((await ai.handle(aiReq({ task: "ocr", files: [f("application/pdf")] }, "tok-t"), deps)).status, 200);
  assertEquals((calls[0] as { max_completion_tokens: number }).max_completion_tokens, ai.TASKS.ocr.maxTokens);
});

Deno.test("ai：個人配額用完回 429，並發請求不超額", async () => {
  const { deps, usage, calls } = aiDeps({ userLimit: 3, globalLimit: 100 });
  const rs = await Promise.all(Array.from({ length: 8 }, () => ai.handle(aiReq({}, "tok-t"), deps)));
  assertEquals(rs.filter((r) => r.status === 200).length, 3);
  assertEquals(rs.filter((r) => r.status === 429).length, 5);
  assertEquals(calls.length, 3); assertEquals(usage.filter((u) => u.status === "done").length, 3);
});

Deno.test("ai：全專案配額用完回 429", async () => {
  const { deps } = aiDeps({ userLimit: 100, globalLimit: 2 });
  assertEquals((await ai.handle(aiReq({}, "tok-t"), deps)).status, 200);
  assertEquals((await ai.handle(aiReq({ task: "qa" }, "tok-s"), deps)).status, 200);
  const r = await ai.handle(aiReq({}, "tok-t"), deps);
  assertEquals(r.status, 429); assert((await r.json()).message.includes("平台"));
});

Deno.test("ai：無法確認用量時拒絕，且不呼叫 OpenAI", async () => {
  const { deps, calls } = aiDeps({ reserve: () => Promise.reject(new Error("connection refused")) });
  assertEquals((await ai.handle(aiReq({}, "tok-t"), deps)).status, 503);
  assertEquals(calls.length, 0);
  assertEquals((await ai.handle(aiReq({}, "tok-t"), aiDeps({ userLimit: NaN }).deps)).status, 500);
});

Deno.test("ai：OpenAI 失敗時退回額度；成功時記為完成", async () => {
  const { deps, usage } = aiDeps({ openai: async () => ({ ok: false, status: 500, body: null }) });
  assertEquals((await ai.handle(aiReq({}, "tok-t"), deps)).status, 502);
  assertEquals(usage[0].status, "failed");
  const thrown = aiDeps({ openai: () => Promise.reject(new Error("timeout")) });
  assertEquals((await ai.handle(aiReq({}, "tok-t"), thrown.deps)).status, 500);
  assertEquals(thrown.usage[0].status, "failed");
});

Deno.test("ai：情境插畫只給老師，存圖後回傳網址，gpt-image-1 不能用時改用下一個繪圖模型", async () => {
  const imgCalls: Array<Record<string, unknown>> = []; const stored: string[] = []
  const over = (first: { ok: boolean; status: number; body: unknown }) => ({
    openaiImage: async (p: unknown) => { imgCalls.push(p as Record<string, unknown>); return imgCalls.length === 1 ? first : { ok: true, status: 200, body: { data: [{ b64_json: "QUJD" }] } } },
    storeImage: async (uid: string, b64: string) => { stored.push(uid + ":" + b64); return "https://x/scenes/a.png" },
  })
  const { deps, calls } = aiDeps(over({ ok: true, status: 200, body: { data: [{ b64_json: "QUJD" }] } }))
  assertEquals((await ai.handle(aiReq({ task: "image", prompt: "市集" }, "tok-s"), deps)).status, 403)
  const r = await ai.handle(aiReq({ task: "image", prompt: "市集" }, "tok-t"), deps)
  assertEquals(r.status, 200); assertEquals((await r.json()).url, "https://x/scenes/a.png")
  assertEquals(imgCalls[0].model, "gpt-image-1"); assertEquals(stored.length, 1); assertEquals(calls.length, 0)
  assertEquals((await ai.handle(aiReq({ task: "image", prompt: "字".repeat(ai.MAX_IMAGE_PROMPT + 1) }, "tok-t"), deps)).status, 400)
  imgCalls.length = 0
  const fb = aiDeps(over({ ok: false, status: 403, body: { error: { message: "verify org" } } }))
  assertEquals((await ai.handle(aiReq({ task: "image", prompt: "市集" }, "tok-t"), fb.deps)).status, 200)
  assertEquals(imgCalls[1].model, "gpt-image-1.5")
});

// ---------- tts ----------
import * as tts from "../functions/tts/index.ts";
function ttsDeps(over: Partial<tts.Deps> = {}) {
  const store = new Set<string>(); const log: string[] = []; let used = 0;
  const deps: tts.Deps = {
    azureKey: "k", userDaily: 100, monthly: 1000,
    getUser: async (t) => ({ "tok-t": { id: "u-t" }, "tok-s": { id: "u-s" } } as Record<string, { id: string }>)[t] || null,
    getRole: async (id) => id === "u-t" ? "teacher" : "student",
    exists: async (p) => store.has(p),
    reserve: async (_u, c, ud) => { if (used + c > ud) throw new Error("quota_user"); used += c; return 1; },
    refund: async (_id, c) => { used -= c; },
    synth: async (ssml) => { log.push(ssml); return { ok: true, status: 200, audio: new Uint8Array([1, 2]) }; },
    store: async (p) => { store.add(p); },
    ...over,
  };
  return { deps, store, log, used: () => used };
}
Deno.test("tts：學生不能用、要登入", async () => {
  const { deps } = ttsDeps();
  assertEquals((await tts.handle(post({ items: [{ text: "你好" }] }), deps)).status, 401);
  assertEquals((await tts.handle(post({ items: [{ text: "你好" }] }, "tok-s"), deps)).status, 403);
});
Deno.test("tts：合成後快取，同一句不再計費；XML 跳脫", async () => {
  const t = ttsDeps();
  const r1 = await (await tts.handle(post({ items: [{ text: "A<B&C", voice: "zh-TW-YunJheNeural" }] }, "tok-t"), t.deps)).json();
  assert(r1.results[0].path.startsWith("model/tts/yunjhe/"));
  assert(t.log[0].includes("A&lt;B&amp;C") && t.log[0].includes("zh-TW-YunJheNeural"));
  const r2 = await (await tts.handle(post({ items: [{ text: "A<B&C", voice: "zh-TW-YunJheNeural" }] }, "tok-t"), t.deps)).json();
  assertEquals(r2.chars, 0); assertEquals(t.log.length, 1); assertEquals(r2.results[0].path, r1.results[0].path);
});
Deno.test("tts：拒絕未知聲音、太長、太多句", async () => {
  const { deps } = ttsDeps();
  assertEquals((await tts.handle(post({ items: [{ text: "你好", voice: "en-US-X" }] }, "tok-t"), deps)).status, 400);
  assertEquals((await tts.handle(post({ items: [{ text: "長".repeat(201) }] }, "tok-t"), deps)).status, 400);
  assertEquals((await tts.handle(post({ items: Array(13).fill({ text: "你" }) }, "tok-t"), deps)).status, 400);
});
Deno.test("tts：超過每日字數回 429；Azure 429 退回未用的字數", async () => {
  const a = ttsDeps();
  assertEquals((await tts.handle(post({ items: [{ text: "長".repeat(150) }] }, "tok-t"), a.deps)).status, 429);
  const b = ttsDeps({ synth: async () => ({ ok: false, status: 429, retryAfter: 5 }) });
  const r = await (await tts.handle(post({ items: [{ text: "你好" }, { text: "謝謝" }] }, "tok-t"), b.deps)).json();
  assertEquals(r.retryAfter, 5); assertEquals(r.results[1].error, "busy"); assertEquals(b.used(), 0);
});
