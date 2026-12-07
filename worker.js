// Cloudflare Worker：替網頁保管 TDX 金鑰，讓一般民眾不用輸入任何帳號。
// 部署：Cloudflare Dashboard → Workers → 建立 Worker → 貼上本檔，
// 再到 Settings → Variables 新增兩個 Secret：TDX_ID、TDX_SECRET。
// 把 Worker 網址填進 taiwan-bus-timetable.html 的 SHARED_PROXY。

const TOKEN_URL = "https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token";
const API = "https://tdx.transportdata.tw/api/basic";
const CORS = {
  "access-control-allow-origin": "*", // 上線後可改成你的網站網址
  "access-control-allow-headers": "accept,authorization",
};

let cached = { token: null, exp: 0 };

async function getToken(env) {
  if (cached.token && Date.now() < cached.exp - 30000) return cached.token;
  const r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: env.TDX_ID,
      client_secret: env.TDX_SECRET,
    }),
  });
  if (!r.ok) throw new Error("token " + r.status);
  const j = await r.json();
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return cached.token;
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405, headers: CORS });

    const url = new URL(request.url);
    // 只轉發公車資料，避免被拿去打其他 TDX 服務
    if (!url.pathname.startsWith("/v2/Bus/")) return new Response("Not Found", { status: 404, headers: CORS });

    // 時刻表一天內很少變，到站時間則短暫快取
    const ttl = url.pathname.includes("EstimatedTimeOfArrival") ? 15 : 3600;
    const cache = caches.default;
    const key = new Request(url.toString(), { method: "GET" });
    const hit = await cache.match(key);
    if (hit) return hit;

    let token;
    try { token = await getToken(env); }
    catch (e) { return new Response("Upstream auth failed", { status: 502, headers: CORS }); }

    const up = await fetch(API + url.pathname + url.search, {
      headers: { authorization: "Bearer " + token, accept: "application/json" },
    });
    const res = new Response(up.body, {
      status: up.status,
      headers: { ...CORS, "content-type": "application/json", "cache-control": "public, max-age=" + ttl },
    });
    if (up.ok) ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  },
};
