// 華語備課通：AI 代理（Supabase Edge Function，名稱：ai；Verify JWT 保持開啟）
// 驗證登入與角色 → 在資料庫交易中保留配額 → 呼叫 OpenAI（限制輸入與輸出大小）→ 結算配額。
// 任何一步無法確認（沒有身分、沒有角色、配額查詢失敗）一律拒絕。
// Secrets：OPENAI_API_KEY；可選 OPENAI_MODEL（預設 gpt-4.1-mini）、DAILY_LIMIT（每人 24 小時，預設 120）、
//          GLOBAL_DAILY_LIMIT（全專案 24 小時，預設 200）、IMAGE_MODEL（預設 gpt-image-1）、IMAGE_QUALITY（預設 medium）
// task=image：情境插畫（老師）。圖片存到公開的 scenes 儲存區，回傳網址。

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// ---------- 大小限制 ----------
export const MAX_BODY = 12 * 1024 * 1024;        // 整個請求 12MB（base64 後）
export const MAX_FILES = 12;
export const MAX_FILE_B64 = 6 * 1024 * 1024;     // 單一檔案 base64 6MB（約 4.5MB 原檔）
export const MAX_PROMPT = { teacher: 60000, student: 1500 }; // 提示字數
export const TASKS: Record<string, { maxTokens: number; roles: string[]; files: boolean }> = {
  ocr: { maxTokens: 6000, roles: ["teacher", "admin"], files: true },
  lesson: { maxTokens: 8000, roles: ["teacher", "admin"], files: false },
  unit: { maxTokens: 6000, roles: ["teacher", "admin"], files: false },
  qa: { maxTokens: 400, roles: ["teacher", "admin", "student"], files: false },
  image: { maxTokens: 0, roles: ["teacher", "admin"], files: false },
};
export const MAX_IMAGE_PROMPT = 4000;
const FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

export interface Deps {
  openaiKey: string;
  model: string;
  userLimit: number;
  globalLimit: number;
  getUser(token: string): Promise<{ id: string } | null>;
  getRole(uid: string): Promise<string | null>;
  reserve(uid: string, kind: string, userLimit: number, globalLimit: number): Promise<number>; // 超額時丟出 quota_user／quota_global
  finish(id: number, tokens: number | null, ok: boolean): Promise<void>;
  openai(payload: unknown): Promise<{ ok: boolean; status: number; body: any }>; // deno-lint-ignore no-explicit-any
  imageModel?: string;
  imageQuality?: string;
  openaiImage?(payload: unknown): Promise<{ ok: boolean; status: number; body: any }>; // deno-lint-ignore no-explicit-any
  storeImage?(uid: string, b64: string): Promise<string>; // 回傳公開網址
}

export async function handle(req: Request, d: Deps): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method", message: "只接受 POST" }, 405);
  let rid: number | null = null;
  try {
    if (!d.openaiKey) return json({ error: "config", message: "後台尚未設定 OPENAI_API_KEY" }, 500);
    if (!(d.userLimit > 0) || !(d.globalLimit > 0)) return json({ error: "config", message: "用量上限設定錯誤" }, 500);
    const len = Number(req.headers.get("content-length") || 0);
    if (len > MAX_BODY) return json({ error: "too_large", message: "上傳的檔案太大" }, 413);

    // 1. 身分與角色
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const user = token ? await d.getUser(token) : null;
    if (!user) return json({ error: "auth", message: "請重新登入" }, 401);
    const role = await d.getRole(user.id);
    if (!role || !["teacher", "admin", "student"].includes(role)) return json({ error: "forbidden", message: "帳號沒有可用的角色" }, 403);

    // 2. 驗證請求內容與大小
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: "too_large", message: "上傳的檔案太大" }, 413);
    let body: Record<string, unknown>;
    try { body = JSON.parse(raw); } catch { return json({ error: "bad_request", message: "格式錯誤" }, 400); }
    const task = String(body?.task || "");
    const spec = TASKS[task];
    if (!spec) return json({ error: "bad_task", message: "未知的功能" }, 400);
    if (!spec.roles.includes(role)) return json({ error: "forbidden", message: "這個帳號不能使用這個功能" }, 403);
    const prompt = String(body.prompt || "");
    const maxPrompt = task === "image" ? MAX_IMAGE_PROMPT : role === "student" ? MAX_PROMPT.student : MAX_PROMPT.teacher;
    if (!prompt || prompt.length > maxPrompt) return json({ error: "bad_request", message: `提示內容需在 1–${maxPrompt} 字之間` }, 400);
    const files = Array.isArray(body.files) ? body.files : [];
    if (files.length && !spec.files) return json({ error: "bad_request", message: "這個功能不能附加檔案" }, 400);
    if (files.length > MAX_FILES) return json({ error: "too_many_files", message: `最多 ${MAX_FILES} 個檔案` }, 400);
    const content: unknown[] = [{ type: "text", text: prompt }];
    for (const f of files as Array<Record<string, unknown>>) {
      const type = String(f?.type || ""); const data = String(f?.data || "");
      if (!FILE_TYPES.includes(type)) return json({ error: "bad_file", message: "只接受 JPG、PNG、WebP 圖片或 PDF" }, 400);
      if (!data || data.length > MAX_FILE_B64 || !/^[A-Za-z0-9+/=]+$/.test(data)) return json({ error: "bad_file", message: "檔案太大或格式錯誤" }, 400);
      if (type === "application/pdf") content.push({ type: "file", file: { filename: "material.pdf", file_data: `data:application/pdf;base64,${data}` } });
      else content.push({ type: "image_url", image_url: { url: `data:${type};base64,${data}`, detail: "high" } });
    }

    // 3. 在資料庫交易中保留配額（並發請求依序檢查，不會超額）
    try {
      rid = await d.reserve(user.id, task, d.userLimit, d.globalLimit);
    } catch (e) {
      const m = String((e as { message?: string })?.message || e);
      if (m.includes("quota_user")) return json({ error: "rate_limited", message: `今天的 AI 使用次數已達上限（${d.userLimit} 次）` }, 429);
      if (m.includes("quota_global")) return json({ error: "rate_limited", message: "平台今天的 AI 額度已用完，請明天再試" }, 429);
      return json({ error: "quota_unavailable", message: "目前無法確認用量，請稍後再試" }, 503);
    }
    if (typeof rid !== "number") return json({ error: "quota_unavailable", message: "目前無法確認用量，請稍後再試" }, 503);

    // 4a. 情境插畫：產生一張圖 → 存到 scenes 儲存區 → 回傳網址
    if (task === "image") {
      if (!d.openaiImage || !d.storeImage) { await d.finish(rid, null, false); rid = null; return json({ error: "config", message: "插畫功能尚未設定" }, 500); }
      // 依序嘗試可用的繪圖模型（帳號沒有權限的模型會被略過）
      const models = [...new Set([d.imageModel || "gpt-image-1", "gpt-image-1.5", "gpt-image-1-mini", "dall-e-3"])];
      const errs: string[] = [];
      let r: { ok: boolean; status: number; body: any } = { ok: false, status: 0, body: null }; // deno-lint-ignore no-explicit-any
      for (const model of models) {
        const dalle = model.startsWith("dall-e");
        r = await d.openaiImage(dalle
          ? { model, prompt: prompt.slice(0, 3900), size: "1792x1024", n: 1 }
          : { model, prompt, size: "1536x1024", quality: d.imageQuality || "medium", n: 1 });
        if (r.ok) break;
        errs.push(`${model}: ${String(r.body?.error?.message || r.status).slice(0, 120)}`);
        if (r.body?.error?.code === "moderation_blocked") break;
        if (![400, 403, 404].includes(r.status)) break;
      }
      const firstErr = errs.join(" / ");
      // dall-e 可能回傳圖片網址：下載後轉成 base64
      if (r.ok && !r.body?.data?.[0]?.b64_json && r.body?.data?.[0]?.url) {
        const img = await fetch(r.body.data[0].url); const buf = new Uint8Array(await img.arrayBuffer());
        let bin = ""; for (let k = 0; k < buf.length; k += 0x8000) bin += String.fromCharCode(...buf.subarray(k, k + 0x8000));
        r.body.data[0].b64_json = btoa(bin);
      }
      const b64 = String(r.body?.data?.[0]?.b64_json || "");
      if (!r.ok || !b64) {
        await d.finish(rid, null, false); rid = null;
        const blocked = r.body?.error?.code === "moderation_blocked";
        const noModel = !r.ok && errs.length > 0 && errs.every((e) => /does not exist|not have access|must be verified/i.test(e));
        return json({ error: blocked ? "refused" : "openai", message: blocked ? "這個畫面描述無法產生插畫，請換個說法" : noModel ? "平台的 OpenAI 帳號目前沒有開放繪圖模型，請管理員到 OpenAI 後台開啟" : `插畫服務暫時無法使用（${r.status}）`, detail: firstErr.slice(0, 600) }, 502);
      }
      const url = await d.storeImage(user.id, b64);
      await d.finish(rid, null, true); rid = null;
      return json({ url });
    }

    // 4. 呼叫 OpenAI（限制輸出長度）
    const r = await d.openai({
      model: d.model,
      max_completion_tokens: spec.maxTokens,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "你是資深的臺灣華語教學（TCFL）課程設計師。全部使用繁體中文與臺灣用語。只回覆一個 JSON 物件。" },
        { role: "user", content },
      ],
    });
    if (!r.ok) {
      await d.finish(rid, null, false); rid = null;
      return json({ error: "openai", message: `AI 服務暫時無法使用（${r.status}）` }, 502);
    }
    const text = String(r.body?.choices?.[0]?.message?.content || "");
    await d.finish(rid, Number(r.body?.usage?.total_tokens) || null, true); rid = null;
    return json({ text, model: d.model, truncated: r.body?.choices?.[0]?.finish_reason === "length" });
  } catch (_e) {
    if (rid !== null) { try { await d.finish(rid, null, false); } catch { /* 保留中的額度仍計入，較保守 */ } }
    return json({ error: "server", message: "伺服器暫時無法處理，請稍後再試" }, 500);
  }
}

async function makeDeps(): Promise<Deps> {
  const { createClient } = await import("npm:@supabase/supabase-js@2");
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const key = Deno.env.get("OPENAI_API_KEY") || "";
  return {
    openaiKey: key,
    model: Deno.env.get("OPENAI_MODEL") || "gpt-4.1-mini",
    userLimit: Number(Deno.env.get("DAILY_LIMIT") || 120),
    globalLimit: Number(Deno.env.get("GLOBAL_DAILY_LIMIT") || 200),
    async getUser(token) { const { data, error } = await admin.auth.getUser(token); return error || !data.user ? null : { id: data.user.id }; },
    async getRole(uid) {
      const { data, error } = await admin.from("profiles").select("role").eq("id", uid).maybeSingle();
      if (error) throw error;
      return data?.role ?? null;
    },
    async reserve(uid, kind, ul, gl) {
      const { data, error } = await admin.rpc("ai_reserve", { p_user: uid, p_kind: kind, p_user_limit: ul, p_global_limit: gl });
      if (error) throw error;
      return Number(data);
    },
    async finish(id, tokens, ok) {
      const { error } = await admin.rpc("ai_finish", { p_id: id, p_tokens: tokens, p_ok: ok });
      if (error) throw error;
    },
    imageModel: Deno.env.get("IMAGE_MODEL") || "gpt-image-1",
    imageQuality: Deno.env.get("IMAGE_QUALITY") || "medium",
    async openaiImage(payload) {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 140000);
      try {
        const r = await fetch("https://api.openai.com/v1/images/generations", {
          method: "POST", signal: ctl.signal,
          headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        return { ok: r.ok, status: r.status, body: await r.json().catch(() => null) };
      } finally { clearTimeout(t); }
    },
    async storeImage(uid, b64) {
      // 公開讀取的 scenes 儲存區（只放情境插畫，不含個人資料）；第一次使用時自動建立
      const { error: ge } = await admin.storage.getBucket("scenes");
      if (ge) await admin.storage.createBucket("scenes", { public: true, fileSizeLimit: 10 * 1024 * 1024, allowedMimeTypes: ["image/png", "image/webp", "image/jpeg"] });
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const path = `${uid}/${crypto.randomUUID()}.png`;
      const { error } = await admin.storage.from("scenes").upload(path, bytes, { contentType: "image/png", upsert: false });
      if (error) throw error;
      return admin.storage.from("scenes").getPublicUrl(path).data.publicUrl;
    },
    async openai(payload) {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 140000);
      try {
        const r = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST", signal: ctl.signal,
          headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        return { ok: r.ok, status: r.status, body: await r.json().catch(() => null) };
      } finally { clearTimeout(t); }
    },
  };
}

if (Deno.env.get("HB_TEST") !== "1") {
  const deps = makeDeps();
  Deno.serve(async (req) => handle(req, await deps));
}
