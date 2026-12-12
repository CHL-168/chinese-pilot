// 華語備課通：學生登入（Supabase Edge Function，名稱：student-login）
// 學生用「班級代碼＋學號＋PIN」登入。這是登入前呼叫的公開端點，所以這一個函式需要關閉 Verify JWT；
// 安全性靠：嘗試次數限制（每個帳號、每個 IP）＋密碼由伺服器密鑰推導（無法繞過本函式直接猜 PIN）。
// Secrets：STUDENT_PEPPER（與 roster 相同）

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

export const MAX_BODY = 512;
export const LIMITS = {
  account: { secs: 900, max: 8 },  // 同一個學生帳號 15 分鐘內最多 8 次（登入成功後歸零）
  ip: { secs: 900, max: 80 },      // 同一個 IP 15 分鐘內最多 80 次（一整班共用網路也夠用）
};

// 與 roster/index.ts 相同的規則（Dashboard 編輯器部署為單一檔案，因此複製一份）
export const studentEmail = (code: string, no: string) => `s-${code.toLowerCase()}-${no}@students.pilot.test`;
export async function studentPass(pepper: string, code: string, no: string, pin: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pepper), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${code.toUpperCase()}:${no}:${pin}`)));
  return "hb-" + Array.from(sig.slice(0, 18), (b) => b.toString(16).padStart(2, "0")).join("");
}

export interface Deps {
  pepper: string;
  rateTake(kind: string, subject: string, secs: number, max: number): Promise<boolean>;
  rateClear(kind: string, subject: string): Promise<void>;
  signIn(email: string, password: string): Promise<{ access_token: string; refresh_token: string; expires_in: number } | null>;
}

export async function handle(req: Request, d: Deps): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method", message: "只接受 POST" }, 405);
  try {
    if (!d.pepper || d.pepper.length < 32) return json({ error: "config", message: "後台尚未設定 STUDENT_PEPPER" }, 500);
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: "too_large", message: "請求太大" }, 413);
    let b: Record<string, unknown>;
    try { b = JSON.parse(raw); } catch { return json({ error: "bad_request", message: "格式錯誤" }, 400); }
    const code = String(b?.code || "").trim().toUpperCase();
    const no = String(b?.no || "").trim().padStart(2, "0");
    const pin = String(b?.pin || "").trim();
    if (!/^[A-Z0-9]{6}$/.test(code) || !/^\d{2}$/.test(no) || !/^\d{4}$/.test(pin)) {
      return json({ error: "bad_login", message: "班級代碼、學號或 PIN 不正確" }, 401);
    }
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
    const acct = `${code}-${no}`;
    if (!(await d.rateTake("login_ip", ip, LIMITS.ip.secs, LIMITS.ip.max))) {
      return json({ error: "rate_limited", message: "嘗試太多次，請 15 分鐘後再試" }, 429);
    }
    if (!(await d.rateTake("login_acct", acct, LIMITS.account.secs, LIMITS.account.max))) {
      return json({ error: "rate_limited", message: "這個帳號嘗試太多次，請 15 分鐘後再試，或請老師重設 PIN" }, 429);
    }
    const s = await d.signIn(studentEmail(code, no), await studentPass(d.pepper, code, no, pin));
    if (!s) return json({ error: "bad_login", message: "班級代碼、學號或 PIN 不正確" }, 401);
    await d.rateClear("login_acct", acct);
    return json({ access_token: s.access_token, refresh_token: s.refresh_token, expires_in: s.expires_in });
  } catch (_e) {
    return json({ error: "server", message: "伺服器暫時無法處理，請稍後再試" }, 500);
  }
}

async function makeDeps(): Promise<Deps> {
  const { createClient } = await import("npm:@supabase/supabase-js@2");
  const url = Deno.env.get("SUPABASE_URL")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(url, service);
  return {
    pepper: Deno.env.get("STUDENT_PEPPER") || "",
    async rateTake(kind, subject, secs, max) {
      const { data, error } = await admin.rpc("rate_take", { p_kind: kind, p_subject: subject, p_window_secs: secs, p_max: max });
      if (error) throw error;
      return data === true;
    },
    async rateClear(kind, subject) { await admin.rpc("rate_clear", { p_kind: kind, p_subject: subject }); },
    async signIn(email, password) {
      // 每次登入用一個不保存 session 的用戶端，避免共用狀態
      const c = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data, error } = await c.auth.signInWithPassword({ email, password });
      return error || !data.session ? null : data.session;
    },
  };
}

if (Deno.env.get("HB_TEST") !== "1") {
  const deps = makeDeps();
  Deno.serve(async (req) => handle(req, await deps));
}
