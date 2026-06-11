# Rejestrator — przeglądarka odpisów KRS

[![Open in Gitpod](https://gitpod.io/button/open-in-gitpod.svg)](https://gitpod.io/#https://github.com/przemekozarek/krs-rejestrator)
[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/przemekozarek/krs-rejestrator)

Lekki klon [rejestr.io](https://rejestr.io): wyszukujesz podmiot po numerze KRS i dostajesz
czytelny widok odpisu aktualnego — dane podmiotu, organy, wspólników, **graf powiązań** (SVG),
**wyniki finansowe rok do roku** oraz kody PKD. Dane pobierane na żywo z otwartego API odpisów
KRS Ministerstwa Sprawiedliwości (`api-krs.ms.gov.pl`).

## Skąd te gwiazdki w nazwiskach

Otwarte API KRS zwraca dane **zanonimizowane** — imiona, nazwiska i PESEL osób fizycznych są
maskowane (zgodnie z interpretacją RODO przez MS). Na webowej wyszukiwarce KRS
(`wyszukiwarka-krs.ms.gov.pl`) te same dane widać w pełnej formie. Nieanonimizowany dostęp
programistyczny (Full API) wymaga decyzji ministra sprawiedliwości i przysługuje tylko
podmiotom wskazanym w ustawie. To nie da się obejść kodem.

## Sprawozdania finansowe

Wyniki finansowe spółek nie znajdują się w odpisie KRS — są publikowane w osobnym
**Repozytorium Dokumentów Finansowych** (RDF) jako PDF-y (rocznik ≤ 2017) lub strukturalny
XML w formacie JPK_SF (od 2018). RDF nie udostępnia otwartego API JSON. W zakładce *Finanse*
aplikacja:

- dla rekordów demo pokazuje pełną tabelę i wykres przychodów/zysku 5 lat wstecz,
- dla podmiotów na żywo prowadzi do oficjalnej wyszukiwarki RDF dla danego numeru KRS.

## Jak to obchodzi CORS

API ministerstwa nie wysyła nagłówków CORS, więc przeglądarka nie może odpytać go bezpośrednio.
Frontend uderza zawsze we **własny origin** (`/api/krs/...`), a zapytanie do ms.gov.pl wykonuje
serwer (zapytania serwer→serwer nie podlegają CORS):

```
przeglądarka ──/api/krs/0000…──► Vite dev proxy (dev) / server.js (prod) ──► api-krs.ms.gov.pl
```

## Uruchomienie w chmurze (bez instalowania czegokolwiek lokalnie)

Kliknij jeden z badge'ów powyżej — **Gitpod** lub **GitHub Codespaces**. Środowisko samo zrobi
`npm install`, odpali serwer deweloperski i otworzy podgląd aplikacji. Żywe dane z API KRS
działają, bo proxy biegnie po stronie zdalnego kontenera. Przydatne zwłaszcza, gdy lokalna
maszyna (np. firmowa) blokuje dostęp do publicznego registry npm.

## Uruchomienie lokalne

Wymagany Node.js ≥ 18.

```bash
npm install

# tryb deweloperski (Vite z proxy, hot-reload)
npm run dev          # → http://localhost:5173

# produkcja (build + Express serwujący frontend i proxy z cachem 1h)
npm run preview      # → http://localhost:3001
```

## Struktura

```
├── index.html          # punkt wejścia
├── vite.config.js      # dev proxy → api-krs.ms.gov.pl
├── server.js           # Express: statyczny dist/ + /api/krs/:nr z cachem in-memory
└── src/
    ├── main.jsx
    └── App.jsx         # całość UI: parser odpisu, widoki, graf powiązań
```

## API proxy

`GET /api/krs/:nr?rejestr=P|S`

- `:nr` — 10 cyfr (walidowane po stronie serwera)
- `rejestr` — `P` (przedsiębiorcy, domyślnie) lub `S` (stowarzyszenia/fundacje)
- odpowiedzi cache'owane w pamięci przez 1 h (nagłówek `x-cache: HIT|MISS`)

## Rekordy demo

`BALTICODE Sp. z o.o.` (0000123456) i `WAWEL LOGISTYKA S.A.` (0000654321) to **fikcyjne**
podmioty wbudowane w aplikację w formacie identycznym z odpowiedzią API — pozwalają obejrzeć
interfejs bez połączenia z internetem.

## Wdrożenie

`server.js` to zwykła aplikacja Express — zadziała na Railway, Render, Fly.io czy własnym VPS
(`npm run build && npm start`, port z `process.env.PORT`). Na Vercel/Netlify zamień proxy na
funkcję serverless o tej samej ścieżce.

## Zastrzeżenie

Narzędzie edukacyjne. Prezentowane dane nie zastępują urzędowego odpisu z KRS.
