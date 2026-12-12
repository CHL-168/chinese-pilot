// 華語備課通：帳號管理（Supabase Edge Function，名稱：roster；Verify JWT 保持開啟）
// action = "teachers"：管理員批次建立體驗教師帳號（必須登入，且資料庫角色為 admin）
// action = "students"：教師替自己的班級建立學生帳號（班級代碼＋學號＋PIN）
// action = "reset_pin"：教師重設自己班上學生的 PIN（有次數限制）
// Secrets：STUDENT_PEPPER（學生密碼推導用，32 字元以上，與 student-login 相同）

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

export const MAX_BODY = 4096;
// 次數限制（以「呼叫次數」計）
export const LIMITS = {
  teachersBatch: { secs: 3600, max: 5 },   // 每位管理員每小時最多 5 次批次建立（每次最多 30 個）
  studentsBatch: { secs: 3600, max: 20 },  // 每位教師每小時最多 20 次建立學生（每次最多 40 個）
  resetTeacher: { secs: 3600, max: 30 },   // 每位教師每小時最多重設 30 次 PIN
  resetStudent: { secs: 3600, max: 5 },    // 同一位學生每小時最多被重設 5 次
};

// ---------- 學生帳號規則（student-login 使用同一份） ----------
export const studentEmail = (code: string, no: string) => `s-${code.toLowerCase()}-${no}@students.pilot.test`;
// 密碼＝HMAC(STUDENT_PEPPER, 代碼:學號:PIN)。不知道伺服器密鑰就無法由 PIN 推得密碼，
// 所以學生只能透過有次數限制的 student-login 登入，不能直接對 Supabase Auth 猜 PIN。
export async function studentPass(pepper: string, code: string, no: string, pin: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pepper), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${code.toUpperCase()}:${no}:${pin}`)));
  return "hb-" + Array.from(sig.slice(0, 18), (b) => b.toString(16).padStart(2, "0")).join("");
}
const rand = (n: number, chars: string) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => chars[b % chars.length]).join("");
export const pin4 = () => String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));

export interface Deps {
  pepper: string;
  getUser(token: string): Promise<{ id: string } | null>;
  getRole(uid: string): Promise<string | null>;
  getClass(id: string): Promise<{ id: string; code: string; teacher_id: string } | null>;
  studentNos(classId: string): Promise<string[]>;
  findStudent(classId: string, no: string): Promise<{ id: string; student_no: string } | null>;
  maxTeacherNo(): Promise<number>;
  createUser(u: { email: string; password: string; meta: Record<string, string> }): Promise<string | null>; // 回傳錯誤訊息
  setPassword(uid: string, password: string): Promise<string | null>;
  rateTake(kind: string, subject: string, secs: number, max: number): Promise<boolean>;
}

const limited = (msg: string) => json({ error: "rate_limited", message: msg }, 429);

export async function handle(req: Request, d: Deps): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method", message: "只接受 POST" }, 405);
  try {
    if (!d.pepper || d.pepper.length < 32) return json({ error: "config", message: "後台尚未設定 STUDENT_PEPPER" }, 500);
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: "too_large", message: "請求太大" }, 413);
    let body: Record<string, unknown>;
    try { body = JSON.parse(raw); } catch { return json({ error: "bad_request", message: "格式錯誤" }, 400); }
    const action = String(body?.action || "");

    // 所有動作：必須是有效登入，且資料庫中的角色為教師或管理員
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const user = token ? await d.getUser(token) : null;
    if (!user) return json({ error: "auth", message: "請重新登入" }, 401);
    const role = await d.getRole(user.id);
    if (role !== "teacher" && role !== "admin") return json({ error: "forbidden", message: "只有教師可以管理帳號" }, 403);

    if (action === "teachers") {
      if (role !== "admin") return json({ error: "forbidden", message: "只有管理員可以建立教師帳號" }, 403);
      const n = Math.min(Math.max(Math.floor(Number(body.count)) || 10, 1), 30);
      if (!(await d.rateTake("teachers_batch", user.id, LIMITS.teachersBatch.secs, LIMITS.teachersBatch.max))) return limited("建立次數太多，請一小時後再試");
      let next = (await d.maxTeacherNo()) + 1;
      const out = [];
      for (let i = 0; i < n; i++, next++) {
        const no = String(next).padStart(2, "0");
        const email = `teacher${no}@pilot.test`;
        const password = `hb-${rand(12, "abcdefghjkmnpqrstuvwxyz23456789")}`;
        const err = await d.createUser({ email, password, meta: { role: "teacher", display_name: `體驗教師 ${no}` } });
        out.push({ email, password: err ? null : password, error: err ? "建立失敗" : null });
      }
      return json({ teachers: out });
    }

    if (action !== "students" && action !== "reset_pin") return json({ error: "bad_action", message: "未知的動作" }, 400);
    const classId = String(body.class_id || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(classId)) return json({ error: "bad_request", message: "班級編號錯誤" }, 400);
    const cls = await d.getClass(classId);
    if (!cls || cls.teacher_id !== user.id) return json({ error: "forbidden", message: "只能管理自己的班級" }, 403);

    if (action === "students") {
      const n = Math.min(Math.max(Math.floor(Number(body.count)) || 3, 1), 40);
      if (!(await d.rateTake("students_batch", user.id, LIMITS.studentsBatch.secs, LIMITS.studentsBatch.max))) return limited("建立次數太多，請一小時後再試");
      const nos = await d.studentNos(cls.id);
      let next = nos.reduce((m, x) => Math.max(m, Number(x) || 0), 0) + 1;
      if (next + n - 1 > 99) return json({ error: "full", message: "一個班級最多 99 個學號" }, 400);
      const out = [];
      for (let i = 0; i < n; i++, next++) {
        const no = String(next).padStart(2, "0");
        const pin = pin4();
        const err = await d.createUser({
          email: studentEmail(cls.code, no), password: await studentPass(d.pepper, cls.code, no, pin),
          meta: { role: "student", class_id: cls.id, student_no: no, display_name: `${no} 號` },
        });
        out.push({ no, pin: err ? null : pin, error: err ? "建立失敗" : null });
      }
      return json({ code: cls.code, students: out });
    }

    // reset_pin
    const no = String(body.student_no || "");
    if (!/^\d{2}$/.test(no)) return json({ error: "bad_request", message: "學號錯誤" }, 400);
    const st = await d.findStudent(cls.id, no);
    if (!st) return json({ error: "notfound", message: "找不到這位學生" }, 404);
    if (!(await d.rateTake("reset_teacher", user.id, LIMITS.resetTeacher.secs, LIMITS.resetTeacher.max))) return limited("重設次數太多，請一小時後再試");
    if (!(await d.rateTake("reset_student", st.id, LIMITS.resetStudent.secs, LIMITS.resetStudent.max))) return limited("這位學生的 PIN 重設太多次，請一小時後再試");
    const pin = pin4();
    const err = await d.setPassword(st.id, await studentPass(d.pepper, cls.code, no, pin));
    if (err) return json({ error: "server", message: "重設失敗" }, 500);
    return json({ no, pin });
  } catch (_e) {
    // 無法確認身分、角色或次數（例如資料庫錯誤）時一律拒絕，不回傳內部訊息
    return json({ error: "server", message: "伺服器暫時無法處理，請稍後再試" }, 500);
  }
}

// ---------- 正式環境的依賴（測試時不載入） ----------
async function makeDeps(): Promise<Deps> {
  const { createClient } = await import("npm:@supabase/supabase-js@2");
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  // deno-lint-ignore no-explicit-any
  const must = (r: { data: any; error: unknown }) => { if (r.error) throw r.error; return r.data; };
  return {
    pepper: Deno.env.get("STUDENT_PEPPER") || "",
    async getUser(token) { const { data, error } = await admin.auth.getUser(token); return error || !data.user ? null : { id: data.user.id }; },
    async getRole(uid) { const r = must(await admin.from("profiles").select("role").eq("id", uid).maybeSingle()); return r?.role ?? null; },
    async getClass(id) { return must(await admin.from("classes").select("id,code,teacher_id").eq("id", id).maybeSingle()); },
    async studentNos(cid) { return (must(await admin.from("profiles").select("student_no").eq("class_id", cid)) || []).map((p: { student_no: string }) => p.student_no); },
    async findStudent(cid, no) { return must(await admin.from("profiles").select("id,student_no").eq("class_id", cid).eq("student_no", no).eq("role", "student").maybeSingle()); },
    async maxTeacherNo() {
      const rows = must(await admin.from("profiles").select("display_name").like("display_name", "體驗教師 %")) || [];
      return rows.reduce((m: number, r: { display_name: string }) => Math.max(m, Number(r.display_name.replace(/\D/g, "")) || 0), 0);
    },
    async createUser(u) {
      const { error } = await admin.auth.admin.createUser({ email: u.email, password: u.password, email_confirm: true, user_metadata: u.meta });
      return error ? error.message : null;
    },
    async setPassword(uid, password) { const { error } = await admin.auth.admin.updateUserById(uid, { password }); return error ? error.message : null; },
    async rateTake(kind, subject, secs, max) {
      return must(await admin.rpc("rate_take", { p_kind: kind, p_subject: subject, p_window_secs: secs, p_max: max })) === true;
    },
  };
}

if (Deno.env.get("HB_TEST") !== "1") {
  const deps = makeDeps();
  Deno.serve(async (req) => handle(req, await deps));
}
