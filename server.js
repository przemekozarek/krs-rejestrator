import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

const UPSTREAM = "https://api-krs.ms.gov.pl/api/krs/OdpisAktualny";
const CACHE_TTL_MS = 60 * 60 * 1000; // 1h — odpisy zmieniają się rzadko
const cache = new Map(); // key -> { ts, status, body }

/* ---- Proxy: GET /api/krs/:nr?rejestr=P ---- */
app.get("/api/krs/:nr", async (req, res) => {
  const nr = String(req.params.nr).replace(/\D/g, "");
  const rejestr = req.query.rejestr === "S" ? "S" : "P";

  if (!/^\d{10}$/.test(nr)) {
    return res.status(400).json({ error: "Numer KRS musi mieć 10 cyfr." });
  }

  const key = `${nr}:${rejestr}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    res.set("x-cache", "HIT");
    return res.status(hit.status).json(hit.body);
  }

  try {
    const r = await fetch(`${UPSTREAM}/${nr}?rejestr=${rejestr}&format=json`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(15000),
    });
    const body = r.ok ? await r.json() : { error: `Upstream HTTP ${r.status}` };
    cache.set(key, { ts: Date.now(), status: r.status, body });
    res.set("x-cache", "MISS");
    return res.status(r.status).json(body);
  } catch (e) {
    return res
      .status(502)
      .json({ error: "Brak połączenia z api-krs.ms.gov.pl", detail: String(e?.message || e) });
  }
});

/* ---- Statyczny frontend z dist/ (po `npm run build`) ---- */
const dist = path.join(__dirname, "dist");
app.use(express.static(dist));
app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));

app.listen(PORT, () => {
  console.log(`KRS Rejestrator → http://localhost:${PORT}`);
});
