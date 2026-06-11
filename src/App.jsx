import React, { useState, useMemo } from "react";

/* ============================================================
   REJESTRATOR — przeglądarka danych KRS (klon rejestr.io)
   Źródło live: api-krs.ms.gov.pl (odpis aktualny, rejestr P/S)
   ============================================================ */

// Endpoint same-origin — proxy robi Vite (dev) lub server.js (produkcja),
// więc przeglądarka nigdy nie odpytuje ms.gov.pl bezpośrednio i CORS nie występuje.
const API = (krs, rejestr) => `/api/krs/${krs}?rejestr=${rejestr}&format=json`;

/* ----------------------- DEMO DATA --------------------------
   Fikcyjne podmioty w formacie zgodnym ze strukturą odpisu KRS,
   żeby parser działał identycznie dla danych demo i live.      */
const DEMO = {
  "0000123456": {
    odpis: {
      naglowekA: {
        rejestr: "P",
        numerKRS: "0000123456",
        dataRejestracjiWKRS: "12.03.2015",
        stanZDnia: "10.06.2026",
      },
      dane: {
        dzial1: {
          danePodmiotu: {
            formaPrawna: "SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ",
            nazwa: "BALTICODE SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ",
            identyfikatory: { nip: "5840000001", regon: "220000001" },
          },
          siedzibaIAdres: {
            siedziba: { kraj: "POLSKA", wojewodztwo: "POMORSKIE", powiat: "GDAŃSK", gmina: "GDAŃSK", miejscowosc: "GDAŃSK" },
            adres: { ulica: "UL. DŁUGA", nrDomu: "47", nrLokalu: "2", kodPocztowy: "80-831", poczta: "GDAŃSK", miejscowosc: "GDAŃSK" },
          },
          kapital: { wysokoscKapitaluZakladowego: { wartosc: "250000,00", waluta: "ZŁOTY" } },
          wspolnicySpzoo: [
            {
              nazwisko: { nazwiskoICzlon: "KOWALSKA" },
              imiona: { imie: "MARTA" },
              udzialy: [{ liczbaUdzialow: "300", wartoscUdzialow: "150000,00 ZŁ" }],
            },
            {
              nazwa: "WAWEL LOGISTYKA SPÓŁKA AKCYJNA",
              krs: "0000654321",
              udzialy: [{ liczbaUdzialow: "200", wartoscUdzialow: "100000,00 ZŁ" }],
            },
          ],
        },
        dzial2: {
          reprezentacja: {
            nazwaOrganu: "ZARZĄD",
            sposobReprezentacji:
              "W PRZYPADKU ZARZĄDU WIELOOSOBOWEGO — DWÓCH CZŁONKÓW ZARZĄDU ŁĄCZNIE LUB CZŁONEK ZARZĄDU ŁĄCZNIE Z PROKURENTEM.",
            sklad: [
              { nazwisko: { nazwiskoICzlon: "KOWALSKA" }, imiona: { imie: "MARTA" }, funkcjaWOrganie: "PREZES ZARZĄDU" },
              { nazwisko: { nazwiskoICzlon: "NOWAK" }, imiona: { imie: "JAN", imieDrugie: "PIOTR" }, funkcjaWOrganie: "WICEPREZES ZARZĄDU" },
            ],
          },
          prokurenci: [
            { nazwisko: { nazwiskoICzlon: "ZIELIŃSKI" }, imiona: { imie: "ADAM" }, rodzajProkury: "PROKURA SAMOISTNA" },
          ],
        },
        dzial3: {
          przedmiotDzialalnosci: {
            przedmiotPrzewazajacejDzialalnosci: [
              { kodDzial: "62", kodKlasa: "01", kodPodklasa: "Z", opis: "DZIAŁALNOŚĆ ZWIĄZANA Z OPROGRAMOWANIEM" },
            ],
            przedmiotPozostalejDzialalnosci: [
              { kodDzial: "62", kodKlasa: "02", kodPodklasa: "Z", opis: "DORADZTWO W ZAKRESIE INFORMATYKI" },
              { kodDzial: "63", kodKlasa: "11", kodPodklasa: "Z", opis: "PRZETWARZANIE DANYCH; ZARZĄDZANIE STRONAMI INTERNETOWYMI (HOSTING)" },
              { kodDzial: "58", kodKlasa: "29", kodPodklasa: "Z", opis: "DZIAŁALNOŚĆ WYDAWNICZA W ZAKRESIE POZOSTAŁEGO OPROGRAMOWANIA" },
            ],
          },
        },
      },
      // Sprawozdania finansowe (RDF, JPK_SF) — dane demonstracyjne
      sprawozdania: [
        { rok: 2020, przychody: 4_120_000, koszty: 3_540_000, zyskNetto:   468_000, sumaAktywow: 3_980_000, kapitalWlasny: 1_240_000, zatrudnienie: 22 },
        { rok: 2021, przychody: 5_840_000, koszty: 4_810_000, zyskNetto:   834_000, sumaAktywow: 4_910_000, kapitalWlasny: 1_870_000, zatrudnienie: 31 },
        { rok: 2022, przychody: 7_210_000, koszty: 6_120_000, zyskNetto:   883_000, sumaAktywow: 6_240_000, kapitalWlasny: 2_540_000, zatrudnienie: 38 },
        { rok: 2023, przychody: 8_960_000, koszty: 7_980_000, zyskNetto:   793_000, sumaAktywow: 7_510_000, kapitalWlasny: 3_120_000, zatrudnienie: 44 },
        { rok: 2024, przychody:10_240_000, koszty: 8_650_000, zyskNetto: 1_288_000, sumaAktywow: 8_690_000, kapitalWlasny: 4_180_000, zatrudnienie: 47 },
      ],
    },
  },
  "0000654321": {
    odpis: {
      naglowekA: {
        rejestr: "P",
        numerKRS: "0000654321",
        dataRejestracjiWKRS: "28.09.2009",
        stanZDnia: "10.06.2026",
      },
      dane: {
        dzial1: {
          danePodmiotu: {
            formaPrawna: "SPÓŁKA AKCYJNA",
            nazwa: "WAWEL LOGISTYKA SPÓŁKA AKCYJNA",
            identyfikatory: { nip: "6760000002", regon: "120000002" },
          },
          siedzibaIAdres: {
            siedziba: { kraj: "POLSKA", wojewodztwo: "MAŁOPOLSKIE", powiat: "KRAKÓW", gmina: "KRAKÓW", miejscowosc: "KRAKÓW" },
            adres: { ulica: "UL. ZABŁOCIE", nrDomu: "12", kodPocztowy: "30-701", poczta: "KRAKÓW", miejscowosc: "KRAKÓW" },
          },
          kapital: { wysokoscKapitaluZakladowego: { wartosc: "4500000,00", waluta: "ZŁOTY" } },
        },
        dzial2: {
          reprezentacja: {
            nazwaOrganu: "ZARZĄD",
            sposobReprezentacji: "DO SKŁADANIA OŚWIADCZEŃ W IMIENIU SPÓŁKI UPRAWNIONYCH JEST DWÓCH CZŁONKÓW ZARZĄDU DZIAŁAJĄCYCH ŁĄCZNIE.",
            sklad: [
              { nazwisko: { nazwiskoICzlon: "WIŚNIEWSKI" }, imiona: { imie: "TOMASZ" }, funkcjaWOrganie: "PREZES ZARZĄDU" },
              { nazwisko: { nazwiskoICzlon: "NOWAK" }, imiona: { imie: "JAN", imieDrugie: "PIOTR" }, funkcjaWOrganie: "CZŁONEK ZARZĄDU" },
            ],
          },
          organNadzoru: [
            {
              nazwaOrganu: "RADA NADZORCZA",
              sklad: [
                { nazwisko: { nazwiskoICzlon: "LEWANDOWSKA" }, imiona: { imie: "ANNA" } },
                { nazwisko: { nazwiskoICzlon: "MAZUR" }, imiona: { imie: "KRZYSZTOF" } },
                { nazwisko: { nazwiskoICzlon: "DUDEK" }, imiona: { imie: "EWA" } },
              ],
            },
          ],
        },
        dzial3: {
          przedmiotDzialalnosci: {
            przedmiotPrzewazajacejDzialalnosci: [
              { kodDzial: "52", kodKlasa: "29", kodPodklasa: "C", opis: "DZIAŁALNOŚĆ POZOSTAŁYCH AGENCJI TRANSPORTOWYCH" },
            ],
            przedmiotPozostalejDzialalnosci: [
              { kodDzial: "49", kodKlasa: "41", kodPodklasa: "Z", opis: "TRANSPORT DROGOWY TOWARÓW" },
              { kodDzial: "52", kodKlasa: "10", kodPodklasa: "B", opis: "MAGAZYNOWANIE I PRZECHOWYWANIE POZOSTAŁYCH TOWARÓW" },
            ],
          },
        },
      },
      sprawozdania: [
        { rok: 2020, przychody: 38_400_000, koszty: 39_100_000, zyskNetto: -710_000, sumaAktywow: 42_500_000, kapitalWlasny: 11_200_000, zatrudnienie: 184 },
        { rok: 2021, przychody: 51_600_000, koszty: 47_800_000, zyskNetto: 3_080_000, sumaAktywow: 48_900_000, kapitalWlasny: 14_100_000, zatrudnienie: 211 },
        { rok: 2022, przychody: 67_300_000, koszty: 60_900_000, zyskNetto: 5_180_000, sumaAktywow: 58_400_000, kapitalWlasny: 18_700_000, zatrudnienie: 246 },
        { rok: 2023, przychody: 61_800_000, koszty: 57_400_000, zyskNetto: 3_560_000, sumaAktywow: 62_100_000, kapitalWlasny: 21_400_000, zatrudnienie: 238 },
        { rok: 2024, przychody: 72_400_000, koszty: 65_200_000, zyskNetto: 5_830_000, sumaAktywow: 71_600_000, kapitalWlasny: 26_100_000, zatrudnienie: 261 },
      ],
    },
  },
};

/* ----------------------- PARSER ----------------------------- */
const txt = (v) => (v == null ? "" : String(v));

function personName(p) {
  if (!p) return "";
  if (p.nazwa) return txt(p.nazwa);
  const last = typeof p.nazwisko === "object" ? p.nazwisko?.nazwiskoICzlon || p.nazwisko?.nazwiskoIczlon : p.nazwisko;
  const im = p.imiona || {};
  const first = typeof im === "object" ? [im.imie, im.imieDrugie].filter(Boolean).join(" ") : txt(im);
  return [first, txt(last)].filter(Boolean).join(" ").trim();
}

function fmtAddress(s) {
  if (!s) return "";
  const a = s.adres || {};
  const line1 = [a.ulica, a.nrDomu && (a.nrLokalu ? `${a.nrDomu}/${a.nrLokalu}` : a.nrDomu)].filter(Boolean).join(" ");
  const line2 = [a.kodPocztowy, a.miejscowosc].filter(Boolean).join(" ");
  return [line1, line2].filter(Boolean).join(", ");
}

function fmtMoney(k) {
  const w = k?.wysokoscKapitaluZakladowego;
  if (!w) return null;
  return `${txt(w.wartosc)} ${txt(w.waluta).replace("ZŁOTY", "PLN")}`;
}

function parseOdpis(json) {
  const o = json?.odpis || json;
  const h = o?.naglowekA || {};
  const d1 = o?.dane?.dzial1 || {};
  const d2 = o?.dane?.dzial2 || {};
  const d3 = o?.dane?.dzial3 || {};
  const pod = d1.danePodmiotu || {};

  const rep = d2.reprezentacja || {};
  const board = (rep.sklad || []).map((p) => ({ name: personName(p), role: txt(p.funkcjaWOrganie) || "CZŁONEK ORGANU", kind: "zarzad" }));

  const nadzorOrgany = d2.organNadzoru || d2.organyNadzoru || [];
  const nadzor = (Array.isArray(nadzorOrgany) ? nadzorOrgany : [nadzorOrgany]).flatMap((org) =>
    (org?.sklad || []).map((p) => ({ name: personName(p), role: txt(org?.nazwaOrganu) || "RADA NADZORCZA", kind: "nadzor" }))
  );

  const prok = (d2.prokurenci || []).map((p) => ({ name: personName(p), role: txt(p.rodzajProkury) || "PROKURENT", kind: "prokura" }));

  const wspolnicy = (d1.wspolnicySpzoo || d1.wspolnicy || []).map((p) => {
    const u = (p.udzialy || [])[0] || {};
    const det = [u.liczbaUdzialow && `${u.liczbaUdzialow} udziałów`, u.wartoscUdzialow].filter(Boolean).join(" · ");
    return { name: personName(p), role: det || "WSPÓLNIK", kind: "wspolnik", isCompany: !!p.nazwa, krs: p.krs };
  });

  const pd = d3.przedmiotDzialalnosci || {};
  const pkdOf = (e) => ({ kod: [e.kodDzial, e.kodKlasa, e.kodPodklasa].filter(Boolean).join("."), opis: txt(e.opis) });
  const pkdMain = (pd.przedmiotPrzewazajacejDzialalnosci || []).map(pkdOf);
  const pkdRest = (pd.przedmiotPozostalejDzialalnosci || []).map(pkdOf);

  return {
    krs: txt(h.numerKRS),
    rejestr: txt(h.rejestr),
    stanZDnia: txt(h.stanZDnia),
    dataRejestracji: txt(h.dataRejestracjiWKRS),
    nazwa: txt(pod.nazwa),
    formaPrawna: txt(pod.formaPrawna),
    nip: txt(pod.identyfikatory?.nip),
    regon: txt(pod.identyfikatory?.regon),
    adres: fmtAddress(d1.siedzibaIAdres),
    miejscowosc: txt(d1.siedzibaIAdres?.siedziba?.miejscowosc),
    wojewodztwo: txt(d1.siedzibaIAdres?.siedziba?.wojewodztwo),
    kapital: fmtMoney(d1.kapital),
    sposobReprezentacji: txt(rep.sposobReprezentacji),
    people: [...board, ...prok, ...nadzor, ...wspolnicy],
    board, prok, nadzor, wspolnicy, pkdMain, pkdRest,
    sprawozdania: Array.isArray(json?.sprawozdania) ? json.sprawozdania : [],
  };
}

/* ----------------------- THEME ------------------------------ */
const KIND = {
  zarzad:   { label: "Zarząd",   color: "#16243D" },
  prokura:  { label: "Prokura",  color: "#0E7C7B" },
  nadzor:   { label: "Nadzór",   color: "#5B6678" },
  wspolnik: { label: "Wspólnicy / kapitał", color: "#B97D10" },
};

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
:root{
  --bg:#EEF0F3; --paper:#FFFFFF; --ink:#16243D; --muted:#5B6678;
  --rule:#D4D9E1; --stamp:#C8102E; --teal:#0E7C7B; --amber:#B97D10;
}
*{box-sizing:border-box}
.kr-root{min-height:100vh;background:var(--bg);color:var(--ink);
  font-family:'IBM Plex Sans',system-ui,sans-serif;font-size:15px;line-height:1.5;}
.kr-shell{max-width:1060px;margin:0 auto;padding:0 20px 64px}
.kr-top{display:flex;align-items:baseline;gap:14px;padding:22px 0 18px;flex-wrap:wrap}
.kr-logo{font-family:'Archivo';font-weight:800;font-size:22px;letter-spacing:-.02em}
.kr-logo b{color:var(--stamp)}
.kr-tag{font-family:'IBM Plex Mono';font-size:11.5px;color:var(--muted);letter-spacing:.04em}
.kr-search{display:flex;gap:0;border:2px solid var(--ink);background:var(--paper);
  max-width:560px;margin:6px 0 10px}
.kr-search input{flex:1;border:0;outline:0;padding:13px 16px;font-family:'IBM Plex Mono';
  font-size:16px;letter-spacing:.08em;color:var(--ink);background:transparent;min-width:0}
.kr-search button{border:0;background:var(--ink);color:#fff;font-family:'Archivo';font-weight:700;
  font-size:14px;padding:0 22px;cursor:pointer;letter-spacing:.03em}
.kr-search button:hover{background:#0d1828}
.kr-search button:disabled{opacity:.5;cursor:wait}
.kr-hint{font-size:13px;color:var(--muted)}
.kr-hint a{color:var(--ink);font-weight:600;cursor:pointer;text-decoration:underline;
  text-decoration-color:var(--stamp);text-underline-offset:3px;background:none;border:none;
  font:inherit;padding:0}
.kr-err{margin:14px 0;border:1px solid var(--stamp);background:#FDF1F2;padding:12px 16px;
  font-size:14px;max-width:640px}
.kr-card{background:var(--paper);border:1px solid var(--rule);margin-top:18px}
.kr-head{padding:26px 28px 22px;border-bottom:1px solid var(--rule);position:relative;overflow:hidden}
.kr-forma{font-family:'IBM Plex Mono';font-size:11.5px;color:var(--muted);letter-spacing:.1em;margin-bottom:6px}
.kr-name{font-family:'Archivo';font-weight:800;font-size:clamp(22px,4vw,34px);
  letter-spacing:-.015em;line-height:1.12;max-width:78%}
.kr-ids{display:flex;gap:22px;flex-wrap:wrap;margin-top:16px;font-family:'IBM Plex Mono';font-size:13px}
.kr-ids span{color:var(--muted);font-size:10.5px;display:block;letter-spacing:.12em;margin-bottom:2px}
.kr-stamp{position:absolute;top:22px;right:24px;transform:rotate(-7deg);
  border:2.5px solid var(--stamp);color:var(--stamp);font-family:'Archivo';font-weight:800;
  font-size:13px;letter-spacing:.18em;padding:6px 14px;border-radius:3px;opacity:.92;
  mask-image:radial-gradient(circle at 30% 40%, black 92%, transparent 100%)}
.kr-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));border-bottom:1px solid var(--rule)}
.kr-meta>div{padding:14px 28px;border-right:1px solid var(--rule)}
.kr-meta>div:last-child{border-right:0}
.kr-meta b{display:block;font-family:'IBM Plex Mono';font-size:10.5px;color:var(--muted);
  letter-spacing:.12em;font-weight:500;margin-bottom:3px}
.kr-tabs{display:flex;border-bottom:1px solid var(--rule);overflow-x:auto}
.kr-tab{border:0;background:none;font-family:'Archivo';font-weight:700;font-size:14px;
  padding:13px 20px;cursor:pointer;color:var(--muted);border-bottom:3px solid transparent;white-space:nowrap}
.kr-tab.on{color:var(--ink);border-bottom-color:var(--stamp)}
.kr-body{padding:24px 28px 30px}
.kr-dzial{font-family:'IBM Plex Mono';font-size:11px;letter-spacing:.16em;color:var(--muted);
  border-bottom:1px solid var(--rule);padding-bottom:6px;margin:26px 0 12px;display:flex;gap:10px;align-items:center}
.kr-dzial:first-child{margin-top:0}
.kr-dzial i{font-style:normal;background:var(--ink);color:#fff;padding:2px 7px;font-weight:600}
.kr-prow{display:flex;justify-content:space-between;gap:14px;padding:9px 0;border-bottom:1px dashed var(--rule);flex-wrap:wrap}
.kr-prow:last-child{border-bottom:0}
.kr-pname{font-weight:600}
.kr-prole{font-family:'IBM Plex Mono';font-size:12px;color:var(--muted);text-align:right}
.kr-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:9px;vertical-align:1px}
.kr-repr{font-size:13.5px;color:var(--muted);background:var(--bg);padding:12px 14px;margin-top:10px}
.kr-pkd{display:flex;gap:14px;padding:8px 0;border-bottom:1px dashed var(--rule);align-items:baseline}
.kr-pkd:last-child{border-bottom:0}
.kr-pkd code{font-family:'IBM Plex Mono';font-size:13px;font-weight:600;background:var(--bg);
  padding:2px 7px;white-space:nowrap}
.kr-pkd.main code{background:var(--ink);color:#fff}
.kr-legend{display:flex;gap:18px;flex-wrap:wrap;margin:4px 0 14px;font-size:12.5px;color:var(--muted)}
.kr-raw{font-family:'IBM Plex Mono';font-size:12px;background:#0d1828;color:#cfe0f5;
  padding:18px;overflow:auto;max-height:480px;white-space:pre}
.kr-foot{margin-top:22px;font-size:12.5px;color:var(--muted);max-width:720px}
.kr-empty{padding:60px 28px;text-align:center;color:var(--muted)}
.kr-empty h2{font-family:'Archivo';font-weight:800;color:var(--ink);font-size:24px;margin:0 0 8px}
.kr-fin{width:100%;border-collapse:collapse;font-size:13.5px;margin-top:6px;font-family:'IBM Plex Sans'}
.kr-fin th,.kr-fin td{text-align:right;padding:9px 12px;border-bottom:1px dashed var(--rule);white-space:nowrap}
.kr-fin th{font-family:'IBM Plex Mono';font-size:10.5px;letter-spacing:.1em;color:var(--muted);
  font-weight:500;border-bottom:1px solid var(--ink);text-transform:uppercase}
.kr-fin th:first-child,.kr-fin td:first-child{text-align:left}
.kr-fin tbody tr:hover{background:var(--bg)}
.kr-fin td.neg{color:var(--stamp);font-weight:600}
.kr-fin .yoy{display:inline-block;margin-left:7px;font-family:'IBM Plex Mono';font-size:10.5px;
  color:var(--teal);padding:1px 5px;background:#E6F1F0;border-radius:2px}
.kr-fin .yoy[data-neg="true"]{color:var(--stamp);background:#FDF1F2}
.kr-anon{background:#FDF8EA;border:1px solid #E8D8A0;color:#6B5310;padding:10px 14px;
  font-size:13px;margin-top:14px;display:flex;gap:10px;align-items:flex-start}
.kr-anon b{font-weight:700}
@media (max-width:640px){
  .kr-name{max-width:100%}
  .kr-stamp{position:static;display:inline-block;margin-top:14px;transform:rotate(-4deg)}
  .kr-meta>div{border-right:0;border-bottom:1px solid var(--rule)}
  .kr-body{padding:20px 18px 26px}
  .kr-head{padding:22px 18px 18px}
}
@media (prefers-reduced-motion:no-preference){
  .kr-card{animation:krIn .35s ease both}
  @keyframes krIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
}
`;

/* ------------------- CONNECTIONS GRAPH ----------------------- */
function Graph({ data }) {
  const W = 720, H = 460, cx = W / 2, cy = H / 2;
  const nodes = data.people.slice(0, 14);
  const R = 165;
  const placed = nodes.map((p, i) => {
    const a = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
    return { ...p, x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) };
  });
  const short = (s) => (s.length > 26 ? s.slice(0, 25) + "…" : s);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img"
      aria-label={`Graf powiązań podmiotu ${data.nazwa}`}
      style={{ display: "block", background: "var(--bg)", border: "1px solid var(--rule)" }}>
      {placed.map((p, i) => (
        <line key={"l" + i} x1={cx} y1={cy} x2={p.x} y2={p.y}
          stroke={KIND[p.kind].color} strokeWidth={p.kind === "zarzad" ? 2.4 : 1.6}
          strokeDasharray={p.kind === "wspolnik" ? "5 4" : "none"} opacity=".75" />
      ))}
      <g>
        <rect x={cx - 92} y={cy - 26} width="184" height="52" fill="var(--ink)" />
        <text x={cx} y={cy - 5} textAnchor="middle" fill="#fff"
          fontFamily="Archivo" fontWeight="800" fontSize="13">{short(data.nazwa)}</text>
        <text x={cx} y={cy + 14} textAnchor="middle" fill="#9FB0C9"
          fontFamily="IBM Plex Mono" fontSize="10.5">KRS {data.krs}</text>
      </g>
      {placed.map((p, i) => (
        <g key={"n" + i}>
          {p.isCompany
            ? <rect x={p.x - 7} y={p.y - 7} width="14" height="14" fill="var(--paper)"
                stroke={KIND[p.kind].color} strokeWidth="2.5" />
            : <circle cx={p.x} cy={p.y} r="8" fill="var(--paper)"
                stroke={KIND[p.kind].color} strokeWidth="2.5" />}
          <text x={p.x} y={p.y + (p.y > cy ? 24 : -16)} textAnchor="middle"
            fontFamily="IBM Plex Sans" fontWeight="600" fontSize="12" fill="var(--ink)">
            {short(p.name)}
          </text>
          <text x={p.x} y={p.y + (p.y > cy ? 38 : -30)} textAnchor="middle"
            fontFamily="IBM Plex Mono" fontSize="9.5" fill={KIND[p.kind].color}>
            {p.role.length > 30 ? KIND[p.kind].label.toUpperCase() : p.role}
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ------------------------- VIEWS ----------------------------- */
function PeopleList({ title, people }) {
  if (!people.length) return null;
  return (
    <>
      <div className="kr-dzial"><i>DZIAŁ 2</i>{title}</div>
      {people.map((p, i) => (
        <div className="kr-prow" key={i}>
          <div className="kr-pname">
            <span className="kr-dot" style={{ background: KIND[p.kind].color }} />
            {p.name}
          </div>
          <div className="kr-prole">{p.role}</div>
        </div>
      ))}
    </>
  );
}

function Przeglad({ d }) {
  return (
    <div>
      <div className="kr-dzial"><i>DZIAŁ 1</i>SIEDZIBA I KAPITAŁ</div>
      <div className="kr-prow"><div className="kr-pname">Adres siedziby</div><div className="kr-prole">{d.adres || "—"}</div></div>
      <div className="kr-prow"><div className="kr-pname">Województwo</div><div className="kr-prole">{d.wojewodztwo || "—"}</div></div>
      {d.kapital && <div className="kr-prow"><div className="kr-pname">Kapitał zakładowy</div><div className="kr-prole">{d.kapital}</div></div>}
      <PeopleList title="ORGAN REPREZENTACJI" people={d.board} />
      {d.sposobReprezentacji && <div className="kr-repr">{d.sposobReprezentacji}</div>}
      <PeopleList title="PROKURENCI" people={d.prok} />
      <PeopleList title="ORGAN NADZORU" people={d.nadzor} />
      {d.wspolnicy.length > 0 && (
        <>
          <div className="kr-dzial"><i>DZIAŁ 1</i>WSPÓLNICY</div>
          {d.wspolnicy.map((p, i) => (
            <div className="kr-prow" key={i}>
              <div className="kr-pname">
                <span className="kr-dot" style={{ background: KIND.wspolnik.color }} />
                {p.name}{p.isCompany ? " (podmiot)" : ""}
              </div>
              <div className="kr-prole">{p.role}{p.krs ? ` · KRS ${p.krs}` : ""}</div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

function Powiazania({ d, source }) {
  const used = [...new Set(d.people.map((p) => p.kind))];
  return (
    <div>
      {source === "live" && (
        <div className="kr-anon">
          <span>⚠</span>
          <div>
            <b>Imiona i nazwiska osób fizycznych są zamaskowane gwiazdkami.</b> To nie efekt
            działania tej aplikacji — Otwarte API KRS Ministerstwa Sprawiedliwości anonimizuje
            dane osobowe. Pełne dane widać na <a href={`https://wyszukiwarka-krs.ms.gov.pl/`}
            target="_blank" rel="noopener noreferrer"
            style={{ color: "inherit", textDecoration: "underline" }}>wyszukiwarce KRS</a>;
            nieanonimizowany dostęp przez API (Full API) wymaga decyzji ministra sprawiedliwości.
          </div>
        </div>
      )}
      <div className="kr-legend" style={{ marginTop: source === "live" ? 14 : 0 }}>
        {used.map((k) => (
          <span key={k}><span className="kr-dot" style={{ background: KIND[k].color }} />{KIND[k].label}</span>
        ))}
      </div>
      {d.people.length ? <Graph data={d} /> : <p style={{ color: "var(--muted)" }}>Brak ujawnionych osób w odpisie.</p>}
    </div>
  );
}

function Dzialalnosc({ d }) {
  return (
    <div>
      <div className="kr-dzial"><i>DZIAŁ 3</i>PRZEDMIOT DZIAŁALNOŚCI (PKD)</div>
      {d.pkdMain.map((p, i) => (
        <div className="kr-pkd main" key={"m" + i}><code>{p.kod}</code><span><b>Przeważająca:</b> {p.opis}</span></div>
      ))}
      {d.pkdRest.map((p, i) => (
        <div className="kr-pkd" key={"r" + i}><code>{p.kod}</code><span>{p.opis}</span></div>
      ))}
      {!d.pkdMain.length && !d.pkdRest.length && <p style={{ color: "var(--muted)" }}>Brak danych o PKD w odpisie.</p>}
    </div>
  );
}

/* --------------------------- FINANSE ------------------------- */
const fmtPLN = (v) => {
  if (v == null || isNaN(v)) return "—";
  const abs = Math.abs(v);
  const s = abs >= 1_000_000
    ? (abs / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2).replace(".", ",") + " mln"
    : abs >= 1_000
    ? Math.round(abs / 1_000).toLocaleString("pl-PL") + " tys."
    : abs.toLocaleString("pl-PL");
  return (v < 0 ? "−" : "") + s + " zł";
};

function FinChart({ rows }) {
  // Grouped bars: przychody (granat) + zysk netto (czerwony stempel), 5 lat
  const W = 700, H = 280, padL = 56, padR = 16, padT = 22, padB = 38;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const maxRev = Math.max(...rows.map((r) => r.przychody));
  const minP = Math.min(0, ...rows.map((r) => r.zyskNetto));
  const maxP = Math.max(...rows.map((r) => r.zyskNetto));
  const top = Math.max(maxRev, maxP);
  const bot = Math.min(0, minP);
  const range = top - bot || 1;
  const y = (v) => padT + (innerH * (top - v)) / range;
  const bw = (innerW / rows.length) * 0.32;
  const slot = innerW / rows.length;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => bot + range * f);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img"
      aria-label="Wykres przychodów i zysku netto rok do roku"
      style={{ display: "block", background: "var(--bg)", border: "1px solid var(--rule)" }}>
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={padL} y1={y(t)} x2={W - padR} y2={y(t)}
            stroke="var(--rule)" strokeDasharray={t === 0 ? "none" : "2 4"} strokeWidth={t === 0 ? 1.2 : 1} />
          <text x={padL - 8} y={y(t) + 3.5} textAnchor="end"
            fontFamily="IBM Plex Mono" fontSize="10" fill="var(--muted)">
            {fmtPLN(t).replace(" zł", "")}
          </text>
        </g>
      ))}
      {rows.map((r, i) => {
        const cx = padL + slot * i + slot / 2;
        const yR = y(Math.max(0, r.przychody)), hR = Math.abs(y(r.przychody) - y(0));
        const yP = y(Math.max(0, r.zyskNetto)), hP = Math.abs(y(r.zyskNetto) - y(0));
        return (
          <g key={r.rok}>
            <rect x={cx - bw - 2} y={yR} width={bw} height={hR} fill="var(--ink)" />
            <rect x={cx + 2} y={yP} width={bw} height={hP}
              fill={r.zyskNetto < 0 ? "var(--stamp)" : "var(--teal)"} />
            <text x={cx} y={H - padB + 18} textAnchor="middle"
              fontFamily="Archivo" fontWeight="700" fontSize="12" fill="var(--ink)">{r.rok}</text>
            <text x={cx - bw / 2 - 2} y={yR - 5} textAnchor="middle"
              fontFamily="IBM Plex Mono" fontSize="9.5" fill="var(--muted)">
              {fmtPLN(r.przychody).replace(" zł", "")}
            </text>
          </g>
        );
      })}
      <g transform={`translate(${padL}, ${H - 8})`}>
        <rect x="0" y="-9" width="10" height="10" fill="var(--ink)" />
        <text x="14" y="0" fontFamily="IBM Plex Sans" fontSize="11" fill="var(--ink)">Przychody</text>
        <rect x="86" y="-9" width="10" height="10" fill="var(--teal)" />
        <text x="100" y="0" fontFamily="IBM Plex Sans" fontSize="11" fill="var(--ink)">Zysk netto</text>
      </g>
    </svg>
  );
}

function Finanse({ d, source }) {
  const rows = d.sprawozdania || [];
  const rdfUrl = `https://ekrs.ms.gov.pl/rdf/pd/search_df`;

  if (!rows.length) {
    return (
      <div>
        <div className="kr-dzial"><i>RDF</i>REPOZYTORIUM DOKUMENTÓW FINANSOWYCH</div>
        <p style={{ color: "var(--muted)", marginTop: 8 }}>
          Sprawozdania finansowe nie są publikowane w odpisie KRS — leżą w osobnym Repozytorium
          Dokumentów Finansowych Ministerstwa Sprawiedliwości. RDF nie udostępnia otwartego API
          JSON, więc pobranie roczników wymaga ręcznego wyszukania (lub osobnego scrapera).
        </p>
        <p style={{ marginTop: 14 }}>
          <a href={rdfUrl} target="_blank" rel="noopener noreferrer"
            style={{ color: "var(--ink)", fontWeight: 600,
              textDecoration: "underline", textDecorationColor: "var(--stamp)",
              textUnderlineOffset: 3 }}>
            Otwórz wyszukiwarkę RDF dla KRS {d.krs} →
          </a>
        </p>
        <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 14 }}>
          Wskazówka: wpisz numer KRS w wyszukiwarce RDF, by zobaczyć listę złożonych
          sprawozdań (PDF dla lat ≤ 2017, JPK_SF XML od 2018).
        </p>
      </div>
    );
  }

  const yoy = (key, i) => {
    if (i === 0) return null;
    const a = rows[i - 1][key], b = rows[i][key];
    if (!a) return null;
    return ((b - a) / Math.abs(a)) * 100;
  };
  const pct = (v) => v == null ? "" : (v >= 0 ? "+" : "") + v.toFixed(1).replace(".", ",") + "%";

  return (
    <div>
      {source === "demo" && (
        <div className="kr-repr" style={{ marginTop: 0, marginBottom: 16 }}>
          <b>Dane demonstracyjne.</b> Realny zestaw sprawozdań pobierzesz z RDF — link niżej.
        </div>
      )}
      <FinChart rows={rows} />
      <div className="kr-dzial" style={{ marginTop: 22 }}><i>RDF</i>WYNIKI ROK DO ROKU</div>
      <div style={{ overflowX: "auto" }}>
        <table className="kr-fin">
          <thead>
            <tr>
              <th>Rok</th>
              <th>Przychody</th>
              <th>Koszty</th>
              <th>Zysk netto</th>
              <th>Marża</th>
              <th>Suma aktywów</th>
              <th>Kapitał własny</th>
              <th>Zatrudnienie</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const marza = (r.zyskNetto / r.przychody) * 100;
              const dRev = yoy("przychody", i);
              return (
                <tr key={r.rok}>
                  <td><b>{r.rok}</b></td>
                  <td>
                    {fmtPLN(r.przychody)}
                    {dRev != null && <span className="yoy" data-neg={dRev < 0}>{pct(dRev)}</span>}
                  </td>
                  <td>{fmtPLN(r.koszty)}</td>
                  <td className={r.zyskNetto < 0 ? "neg" : ""}>{fmtPLN(r.zyskNetto)}</td>
                  <td>{marza.toFixed(1).replace(".", ",")}%</td>
                  <td>{fmtPLN(r.sumaAktywow)}</td>
                  <td>{fmtPLN(r.kapitalWlasny)}</td>
                  <td>{r.zatrudnienie ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p style={{ marginTop: 18 }}>
        <a href={rdfUrl} target="_blank" rel="noopener noreferrer"
          style={{ color: "var(--ink)", fontWeight: 600,
            textDecoration: "underline", textDecorationColor: "var(--stamp)",
            textUnderlineOffset: 3 }}>
          Zobacz oryginalne sprawozdania w RDF →
        </a>
      </p>
    </div>
  );
}

/* -------------------------- APP ------------------------------ */
export default function App() {
  const [query, setQuery] = useState("");
  const [raw, setRaw] = useState(null);
  const [source, setSource] = useState(null); // 'live' | 'demo'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("przeglad");

  const data = useMemo(() => (raw ? parseOdpis(raw) : null), [raw]);

  async function lookup(krsInput) {
    const krs = txt(krsInput ?? query).replace(/\D/g, "").padStart(10, "0");
    if (!/^\d{10}$/.test(krs)) {
      setError("Numer KRS to 10 cyfr — np. 0000123456.");
      return;
    }
    setLoading(true); setError(null); setTab("przeglad");
    if (DEMO[krs]) {
      setRaw(DEMO[krs]); setSource("demo"); setLoading(false); setQuery(krs);
      return;
    }
    try {
      let serverDown = false;
      for (const rej of ["P", "S"]) {
        const r = await fetch(API(krs, rej));
        if (r.ok) {
          const j = await r.json();
          setRaw(j); setSource("live"); setLoading(false); setQuery(krs);
          return;
        }
        if (r.status >= 500) serverDown = true;
      }
      setError(
        serverDown
          ? "API odpisów KRS chwilowo nie odpowiada. Spróbuj ponownie za chwilę."
          : `Nie znaleziono podmiotu o numerze KRS ${krs} w rejestrze przedsiębiorców ani stowarzyszeń.`
      );
    } catch (e) {
      setError("Nie udało się połączyć z API odpisów KRS. Sprawdź połączenie z internetem lub spróbuj ponownie za chwilę — możesz też obejrzeć rekordy demo poniżej.");
    }
    setLoading(false);
  }

  const TABS = [
    ["przeglad", "Przegląd"],
    ["powiazania", "Powiązania"],
    ["finanse", "Finanse"],
    ["dzialalnosc", "Działalność"],
    ["odpis", "Odpis (JSON)"],
  ];

  return (
    <div className="kr-root">
      <style>{CSS}</style>
      <div className="kr-shell">
        <div className="kr-top">
          <div className="kr-logo">REJESTRA<b>TOR</b></div>
          <div className="kr-tag">PRZEGLĄDARKA ODPISÓW KRS · API MS.GOV.PL</div>
        </div>

        <div className="kr-search">
          <input
            value={query}
            placeholder="Numer KRS, np. 0000123456"
            inputMode="numeric"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && lookup()}
            aria-label="Numer KRS"
          />
          <button onClick={() => lookup()} disabled={loading}>{loading ? "Szukam…" : "Sprawdź"}</button>
        </div>
        <div className="kr-hint">
          Rekordy demo:{" "}
          <a onClick={() => lookup("0000123456")}>BALTICODE Sp. z o.o.</a>{" · "}
          <a onClick={() => lookup("0000654321")}>WAWEL LOGISTYKA S.A.</a>
          {" "}— lub wpisz prawdziwy numer KRS, aby pobrać odpis na żywo.
        </div>

        {error && <div className="kr-err">{error}</div>}

        {!data && !error && (
          <div className="kr-card kr-empty">
            <h2>Sprawdź dowolny podmiot z KRS</h2>
            <p>Wpisz 10-cyfrowy numer KRS, aby zobaczyć dane podmiotu, organy, wspólników,<br />graf powiązań i kody PKD — w układzie odpisu aktualnego.</p>
          </div>
        )}

        {data && (
          <div className="kr-card" key={data.krs}>
            <div className="kr-head">
              <div className="kr-forma">{data.formaPrawna || "PODMIOT KRS"}</div>
              <div className="kr-name">{data.nazwa || "—"}</div>
              <div className="kr-stamp">{source === "demo" ? "REKORD DEMO" : "ODPIS AKTUALNY"}</div>
              <div className="kr-ids">
                <div><span>KRS</span>{data.krs}</div>
                {data.nip && <div><span>NIP</span>{data.nip}</div>}
                {data.regon && <div><span>REGON</span>{data.regon}</div>}
              </div>
            </div>
            <div className="kr-meta">
              <div><b>SIEDZIBA</b>{data.miejscowosc || "—"}</div>
              <div><b>DATA REJESTRACJI</b>{data.dataRejestracji || "—"}</div>
              <div><b>STAN NA DZIEŃ</b>{data.stanZDnia || "—"}</div>
              <div><b>OSOBY W ODPISIE</b>{data.people.length}</div>
            </div>
            <div className="kr-tabs" role="tablist">
              {TABS.map(([id, label]) => (
                <button key={id} role="tab" aria-selected={tab === id}
                  className={"kr-tab" + (tab === id ? " on" : "")}
                  onClick={() => setTab(id)}>{label}</button>
              ))}
            </div>
            <div className="kr-body">
              {tab === "przeglad" && <Przeglad d={data} />}
              {tab === "powiazania" && <Powiazania d={data} source={source} />}
              {tab === "finanse" && <Finanse d={data} source={source} />}
              {tab === "dzialalnosc" && <Dzialalnosc d={data} />}
              {tab === "odpis" && <pre className="kr-raw">{JSON.stringify(raw, null, 2)}</pre>}
            </div>
          </div>
        )}

        <p className="kr-foot">
          Dane live pochodzą z otwartego API odpisów KRS Ministerstwa Sprawiedliwości
          (api-krs.ms.gov.pl). Rekordy demo (BALTICODE, WAWEL LOGISTYKA) są fikcyjne i służą
          wyłącznie prezentacji interfejsu. Narzędzie edukacyjne — nie zastępuje urzędowego odpisu.
        </p>
      </div>
    </div>
  );
}
