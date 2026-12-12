// 華語備課通：AI 示範音（Supabase Edge Function，名稱：tts；Verify JWT 保持開啟）
// 老師送來一批句子 → 已合成過的直接回傳 → 其餘用 Azure 臺灣華語語音合成 → 存到 audio/model/tts/ → 回傳路徑。
// 同一個聲音、同一句話只合成一次（所有老師共用快取）。用字數計算額度，與 AI 生成次數分開。
// Secrets：AZURE_SPEECH_KEY、AZURE_SPEECH_REGION（預設 eastasia）；
//          可選 TTS_USER_DAILY_CHARS（每人 24 小時，預設 30000）、TTS_MONTHLY_CHARS（全平台本月，預設 450000）

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

export const VOICES = ["zh-TW-HsiaoChenNeural", "zh-TW-HsiaoYuNeural", "zh-TW-YunJheNeural"];
export const MAX_ITEMS = 12;
export const MAX_TEXT = 200;
export const CONCURRENCY = 4; // 同時合成的句數（免費方案有速率限制）

export interface Deps {
  azureKey: string;
  userDaily: number;
  monthly: number;
  getUser(token: string): Promise<{ id: string } | null>;
  getRole(uid: string): Promise<string | null>;
  exists(path: string): Promise<boolean>;
  reserve(uid: string, chars: number, userDaily: number, monthly: number): Promise<number>; // 超額丟出 quota_user／quota_month
  refund(id: number, chars: number): Promise<void>;
  synth(ssml: string): Promise<{ ok: boolean; status: number; audio?: Uint8Array; retryAfter?: number }>;
  store(path: string, audio: Uint8Array): Promise<void>;
}

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
export const ssmlOf = (text: string, voice: string) =>
  `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="zh-TW"><voice name="${voice}"><prosody rate="-10%">${xml(text)}</prosody></voice></speak>`;
export async function pathOf(text: string, voice: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(voice + "\n" + text));
  const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
  return `model/tts/${voice.replace(/^zh-TW-|Neural$/g, "").toLowerCase()}/${hex}.mp3`;
}

export async function handle(req: Request, d: Deps): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method", message: "只接受 POST" }, 405);
  let rid: number | null = null; let reserved = 0; let used = 0;
  try {
    if (!d.azureKey) return json({ error: "config", message: "後台尚未設定 AZURE_SPEECH_KEY" }, 500);
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const user = token ? await d.getUser(token) : null;
    if (!user) return json({ error: "auth", message: "請重新登入" }, 401);
    const role = await d.getRole(user.id);
    if (role !== "teacher" && role !== "admin") return json({ error: "forbidden", message: "只有老師可以產生示範音" }, 403);

    const raw = await req.text();
    if (raw.length > 20000) return json({ error: "too_large", message: "一次送出的句子太多" }, 413);
    let body: Record<string, unknown>;
    try { body = JSON.parse(raw); } catch { return json({ error: "bad_request", message: "格式錯誤" }, 400); }
    const items = Array.isArray(body?.items) ? body.items as Array<Record<string, unknown>> : [];
    if (!items.length || items.length > MAX_ITEMS) return json({ error: "bad_request", message: `一次 1–${MAX_ITEMS} 句` }, 400);
    const list: { text: string; voice: string; path: string }[] = [];
    for (const it of items) {
      const text = String(it?.text || "").trim(); const voice = String(it?.voice || VOICES[0]);
      if (!text || text.length > MAX_TEXT) return json({ error: "bad_request", message: `每句 1–${MAX_TEXT} 字` }, 400);
      if (!VOICES.includes(voice)) return json({ error: "bad_request", message: "不支援這個聲音" }, 400);
      list.push({ text, voice, path: await pathOf(text, voice) });
    }

    // 1. 已合成過的直接回傳
    const out: { path?: string; error?: string }[] = [];
    const todo: number[] = [];
    for (let i = 0; i < list.length; i++) {
      if (await d.exists(list[i].path)) out[i] = { path: list[i].path }; else todo.push(i);
    }
    if (!todo.length) return json({ results: out, chars: 0 });

    // 2. 保留字數額度
    reserved = todo.reduce((a, i) => a + list[i].text.length, 0);
    try { rid = await d.reserve(user.id, reserved, d.userDaily, d.monthly); } catch (e) {
      const m = String((e as { message?: string })?.message || e);
      if (m.includes("quota_month")) return json({ error: "rate_limited", message: "平台本月的語音額度已用完，下個月會恢復；仍可自己錄示範音" }, 429);
      if (m.includes("quota_user")) return json({ error: "rate_limited", message: `今天產生的示範音已達上限（${d.userDaily} 字），明天再繼續` }, 429);
      return json({ error: "quota_unavailable", message: "目前無法確認用量，請稍後再試" }, 503);
    }

    // 3. 逐句合成（免費方案有速率限制：遇到 429 就停，讓前端稍後再送）
    let retryAfter = 0;
    const one = async (i: number) => {
      if (retryAfter) { out[i] = { error: "busy" }; return; }
      const { text, voice, path } = list[i];
      const r = await d.synth(ssmlOf(text, voice));
      if (r.ok && r.audio && r.audio.length) { await d.store(path, r.audio); out[i] = { path }; used += text.length; }
      else if (r.status === 429) { retryAfter = retryAfter || r.retryAfter || 10; out[i] = { error: "busy" }; }
      else if (r.status === 401 || r.status === 403) { out[i] = { error: "auth" }; retryAfter = -1; }
      else out[i] = { error: `azure_${r.status}` };
    };
    for (let k = 0; k < todo.length; k += CONCURRENCY) await Promise.all(todo.slice(k, k + CONCURRENCY).map(one));
    if (reserved > used && rid !== null) await d.refund(rid, reserved - used);
    if (retryAfter === -1) return json({ error: "config", message: "Azure 語音金鑰或區域設定不正確，請檢查 AZURE_SPEECH_KEY 與 AZURE_SPEECH_REGION" }, 502);
    return json({ results: out, chars: used, retryAfter: retryAfter || undefined });
  } catch (_e) {
    if (rid !== null && reserved > used) { try { await d.refund(rid, reserved - used); } catch { /* */ } }
    return json({ error: "server", message: "伺服器暫時無法處理，請稍後再試" }, 500);
  }
}

async function makeDeps(): Promise<Deps> {
  const { createClient } = await import("npm:@supabase/supabase-js@2");
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const key = (Deno.env.get("AZURE_SPEECH_KEY") || "").trim();
  const region = (Deno.env.get("AZURE_SPEECH_REGION") || "eastasia").trim().toLowerCase();
  return {
    azureKey: key,
    userDaily: Number(Deno.env.get("TTS_USER_DAILY_CHARS") || 30000),
    monthly: Number(Deno.env.get("TTS_MONTHLY_CHARS") || 450000),
    async getUser(token) { const { data, error } = await admin.auth.getUser(token); return error || !data.user ? null : { id: data.user.id }; },
    async getRole(uid) {
      const { data, error } = await admin.from("profiles").select("role").eq("id", uid).maybeSingle();
      if (error) throw error;
      return data?.role ?? null;
    },
    async exists(path) {
      const dir = path.slice(0, path.lastIndexOf("/")); const name = path.slice(path.lastIndexOf("/") + 1);
      const { data, error } = await admin.storage.from("audio").list(dir, { search: name, limit: 1 });
      return !error && !!data?.some((f) => f.name === name);
    },
    async reserve(uid, chars, ud, mo) {
      const { data, error } = await admin.rpc("tts_reserve", { p_user: uid, p_chars: chars, p_user_daily: ud, p_month: mo });
      if (error) throw error;
      return Number(data);
    },
    async refund(id, chars) { const { error } = await admin.rpc("tts_refund", { p_id: id, p_chars: chars }); if (error) throw error; },
    async synth(ssml) {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 30000);
      try {
        const r = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
          method: "POST", signal: ctl.signal,
          headers: { "Ocp-Apim-Subscription-Key": key, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "huayu-beike" },
          body: ssml,
        });
        if (!r.ok) return { ok: false, status: r.status, retryAfter: Number(r.headers.get("retry-after")) || undefined };
        return { ok: true, status: r.status, audio: new Uint8Array(await r.arrayBuffer()) };
      } catch { return { ok: false, status: 0 }; } finally { clearTimeout(t); }
    },
    async store(path, audio) {
      const { error } = await admin.storage.from("audio").upload(path, audio, { contentType: "audio/mpeg", upsert: true });
      if (error) throw error;
    },
  };
}

if (Deno.env.get("HB_TEST") !== "1") {
  const deps = makeDeps();
  Deno.serve(async (req) => handle(req, await deps));
}
