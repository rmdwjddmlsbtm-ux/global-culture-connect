/* 글로벌 인연 — 육십갑자 궁합보기 UI (compatibility.html)
 *  - URL 쿼리(a_name, a_birth, a_time, a_gender …) · 이 기기 기억(gcc_compat_people_v1) · 사이트 프로필(gcc_profiles_v1)에서 자동 입력
 *  - 두 생년월일이 모두 있으면 열자마자 무료 맛보기 자동 계산
 *  - 무료: 년주·일주·월주·시주, 띠, 일간, 오행 균형, 점수, 한 줄 총평, 키워드
 *  - 유료(5,000원): 잠금 영역 → 무통장 입금 안내(카드결제는 오픈 준비 중) → 운영자 확인 코드(manualCodesSha256)로 전체 리포트 표시
 *  ⚠ 가짜 결제 성공 처리 없음. 카드번호를 이 페이지에서 받지 않음. 결제 검증 없이는 절대 잠금을 해제하지 않음.
 */
(function () {
  "use strict";

  var E = window.GCC_COMPAT_ENGINE;
  if (!E) return;

  /* ═══════════════════════════════════════════════════════════════
     PAYMENT_CONFIG — 결제 설정 (여기만 바꾸면 결제 방식이 바뀝니다)
     · 사업자: 긍정의 뉴스(513-17-76440) — 2026-12-29 명의 통일
     · 현재(1단계): 카드결제 오픈 준비 중(페이앱 심사 진행 중) · 결제 링크 없음(paymentLinkUrl 빈 값)
       → 우선 이용: 무료 맛보기 / 무통장 입금 NH농협 351-0443-7851-53 (예금주: 조영덕) 5,000원
       → 입금자명을 운영자(054-443-6655 · rmdwjddmlsbtm@gmail.com)에게 알리면 운영자가 입금을 확인해
         '확인 코드'(manualCodesSha256 에 해시로 저장)를 알려 주고, 구매자가 이 페이지에 코드를 넣으면 전체 리포트가 열립니다.
       ※ 코드는 입금 확인 뒤 운영자만 알려 주는 값입니다(가짜 결제 성공 처리 아님 · 소스에는 해시만 있음).
     · 2단계(카드결제 승인 후): PG 결제링크 URL을 paymentLinkUrl 한 줄에 넣고
         appendOrderParams 를 true 로 바꾸면 됩니다.
     · 자동 확인(2단계): verifyUrl 에 서버리스(Cloudflare Worker / Vercel Function 등) 엔드포인트를 넣으면
       GET {verifyUrl}?orderId=...&amount=5000 → {"ok":true} 응답으로 자동으로 잠금이 풀립니다.
       결제 페이지가 returnUrl 로 돌려보낼 때 ?paid=1&order=<주문번호> 를 붙이면 이 페이지가 검증합니다.
     ═══════════════════════════════════════════════════════════════ */
  var PAYMENT_CONFIG = {
    productName: "글로벌 인연 · 육십갑자 궁합 상세 리포트",
    priceKRW: 5000,
    currency: "KRW",
    provider: "",                       // 미연결(카드결제 오픈 준비 중 · 페이앱 심사 진행 중) → 승인 후 "payapp" | "toss-payments" | "portone"
    paymentLinkUrl: "",                 // 카드결제 승인 후 결제링크 URL을 여기에 (빈 값이면 결제 버튼은 무통장 입금 안내만 표시)
    bankAccount: { bank: "NH농협", number: "351-0443-7851-53", holder: "조영덕" },
    appendOrderParams: false,           // PG 결제링크로 바꿀 때 true 검토
    successReturnUrl: "",               // 비우면 현재 페이지(https://culture.dangttuk.kr/compatibility.html)로 복귀
    failReturnUrl: "",
    verifyUrl: "",                      // ← 자동 결제 검증 엔드포인트 (GET ?orderId=...&amount=5000 → {"ok":true})
    manualCodesSha256: [
    "cd75f4a3436bb1a4debbe06fb9c508f87958a8958892e627c479bf0bd44f8199", // TT-XTZ4-T2V6
    "d21d87ac2447cdd7f0f3331bea14a16b85938254a8c85a6a113d2b15e64de4d9", // TT-DWEN-P97U
    "dfc9eb8452bf89531fecdbf43948538f22af3c26f8ef1e6c963a4e3d8aa2b077", // TT-BAFE-G4JW
    "bb5e1bc93202058bba093b0d628c73a9011dbd2fdc08a996de23fb67837b9902", // TT-DFEV-B955
    "ec622bebc98c708827136a00684694b14b860bb0850830b6e923ee8429e7f2de", // TT-KS58-9592
    "fed7a04e74fd4586b6dbae30d7d21a87b6556ec248fb444c28c9ca40debba28d", // TT-UTZ9-D232
    "a4d599045e434c4f0818f44793cfe88e60625a8b92985d054b59be2171c6cfdf", // TT-X3HM-WVZR
    "788c1be6d497781a229063500adf02b3c5c320b98f9fb87e706d8267be4f7380", // TT-EMRT-FC3M
    "29d5acd65b0bc16caaab5acd1223c553aa2e636cdfdbe307a99413740483fadd", // TT-CK37-8ZZ9
    "1f594f1e6b497537c59fb02de4e99f048ed96b67a27c90736819360c1ef8107e", // TT-Q365-E3PJ
    ],
    orderIdPrefix: "GCC-CP-",
    supportPhone: "054-443-6655",
    supportEmail: "rmdwjddmlsbtm@gmail.com"
  };

  var MEM_KEY = "gcc_compat_people_v1";     // 궁합 입력 기억 (이 기기만)
  var PROFILES_KEY = "gcc_profiles_v1";     // 메인 페이지 프로필 (기존)
  var LANGS = ["ko", "en", "vi", "zh", "ja", "th"];
  var LANG_SHORT = { ko: "KO", en: "EN", vi: "VI", zh: "ZH", ja: "JA", th: "TH" };

  var state = { an: null, paid: false, orderId: "", verifiedMsg: "", mode: "couple" };
  var MODES = ["couple", "business", "work", "family", "friend", "career"];
  var TG_KEYS = ["bi", "sik", "jae", "gwan", "in"];

  /* ── 유틸 ── */
  function t(key, lang) {
    if (window.GCC_I18N && window.GCC_I18N.t) return window.GCC_I18N.t(key, lang) || key;
    return key;
  }
  function curLang() { return (window.GCC_I18N && window.GCC_I18N.lang) || "ko"; }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function fmt(s, map) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; });
  }

  /* ── 저장소 ── */
  function loadMem() {
    try { return JSON.parse(localStorage.getItem(MEM_KEY) || "null") || {}; } catch (e) { return {}; }
  }
  function saveMem(m) { try { localStorage.setItem(MEM_KEY, JSON.stringify(m)); } catch (e) {} }
  function loadProfiles() {
    try { var a = JSON.parse(localStorage.getItem(PROFILES_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function profileToPerson(p) {
    if (!p) return { name: "", birth: "", cal: "solar", leap: false, hour: "", gender: "" };
    var hr = p.birthTime;
    return {
      name: p.nick || "",
      birth: p.birth || "",
      cal: p.birthCal === "lunar" ? "lunar" : "solar",
      leap: !!p.leap,
      hour: (hr === 0 || (hr !== undefined && hr !== null && hr !== "")) ? String(hr) : "",
      gender: p.gender || ""
    };
  }

  /* ── 입력값 정규화 ── */
  function normTime(v) {
    if (v === null || v === undefined) return "";
    var s = String(v).trim();
    if (!s || s === "unknown" || s === "null") return "";
    var m = /^(\d{1,2})(?::\d{2})?$/.exec(s);
    if (!m) return "";
    var n = +m[1];
    return (n >= 0 && n <= 23) ? String(n) : "";
  }
  function normCal(v) {
    var s = String(v || "").toLowerCase();
    return (s === "lunar" || s === "음력") ? "lunar" : "solar";
  }
  function normLeap(v) {
    return v === true || v === 1 || v === "1" || v === "true" || v === "on";
  }
  function normGender(v) {
    var s = String(v || "").toLowerCase();
    if (s === "f" || s === "female" || s === "여" || s === "여성") return "f";
    if (s === "m" || s === "male" || s === "남" || s === "남성") return "m";
    if (s === "o" || s === "other" || s === "기타") return "o";
    return "";
  }
  function normBirth(v) {
    var m = /^(\d{4})[-./]?(\d{1,2})[-./]?(\d{1,2})$/.exec(String(v || "").trim());
    if (!m) return "";
    return m[1] + "-" + E.pad2(+m[2]) + "-" + E.pad2(+m[3]);
  }

  /* ── URL 쿼리 · 기억 · 프로필에서 자동 입력 ── */
  function readQueryPeople() {
    var q = new URLSearchParams(location.search);
    function g(k) { return q.get(k); }
    function person(prefix) {
      var birth = normBirth(g(prefix + "_birth"));
      var has = g(prefix + "_name") !== null || birth || g(prefix + "_time") !== null || g(prefix + "_gender") !== null || g(prefix + "_cal") !== null;
      if (!has) return null;
      return {
        name: (g(prefix + "_name") || "").slice(0, 20),
        birth: birth,
        cal: normCal(g(prefix + "_cal")),
        leap: normLeap(g(prefix + "_leap")),
        hour: normTime(g(prefix + "_time")),
        gender: normGender(g(prefix + "_gender"))
      };
    }
    return { a: person("a"), b: person("b") };
  }

  function mergePerson(levels) {
    var out = { name: "", birth: "", cal: "solar", leap: false, hour: "", gender: "" };
    ["name", "birth", "hour", "gender"].forEach(function (f) {
      for (var i = 0; i < levels.length; i++) {
        var lv = levels[i];
        if (lv && lv[f]) { out[f] = lv[f]; break; }
      }
    });
    for (var j = 0; j < levels.length; j++) {
      var l = levels[j];
      if (l && (l.cal === "lunar" || l.birth)) { out.cal = l.cal || "solar"; out.leap = !!l.leap; break; }
    }
    if (out.cal !== "lunar") out.leap = false;
    return out;
  }

  function resolvePeople() {
    var qp = readQueryPeople();
    var mem = loadMem();
    var profs = loadProfiles();
    var latest = profs.length ? profileToPerson(profs[profs.length - 1]) : null;
    var prev = profs.length > 1 ? profileToPerson(profs[profs.length - 2]) : null;

    var a = mergePerson([qp.a, mem.a, latest]);
    var b = mergePerson([qp.b, mem.b, prev]);
    var touched = !!(qp.a || qp.b || (mem.a && (mem.a.birth || mem.a.name)) || (mem.b && (mem.b.birth || mem.b.name)) || (latest && (latest.birth || latest.name)));
    return { a: a, b: b, fromQuery: !!(qp.a || qp.b), touched: touched };
  }

  function setLeapVisibility(role) {
    var cal = $(role + "Cal").value;
    var wrap = $(role + "LeapWrap");
    if (wrap) wrap.hidden = cal !== "lunar";
    if (cal !== "lunar") $(role + "Leap").checked = false;
  }

  function setFormPerson(role, p) {
    if (!p) return;
    $(role + "Name").value = p.name || "";
    $(role + "Birth").value = /^\d{4}-\d{2}-\d{2}$/.test(p.birth || "") ? p.birth : "";
    $(role + "Cal").value = p.cal === "lunar" ? "lunar" : "solar";
    $(role + "Leap").checked = p.cal === "lunar" && !!p.leap;
    $(role + "Time").value = p.hour === "" || p.hour === null || p.hour === undefined ? "" : String(p.hour);
    $(role + "Gender").value = p.gender || "";
    setLeapVisibility(role);
  }

  function readFormPerson(role) {
    var birth = $(role + "Birth").value || "";
    var cal = $(role + "Cal").value === "lunar" ? "lunar" : "solar";
    return {
      name: ($(role + "Name").value || "").trim().slice(0, 20),
      birth: birth,
      cal: cal,
      leap: cal === "lunar" && $(role + "Leap").checked,
      hour: $(role + "Time").value,
      gender: $(role + "Gender").value || ""
    };
  }

  /* ── 궁합 종류(모드) 도우미 ── */
  function modeOf(an) { return (an && an.mode) || "couple"; }
  function scoreLabel(an) {
    var m = modeOf(an);
    return t(m === "couple" ? "cp.score" : "cp.mscore." + m);
  }
  function tierText(an, lang) {
    var m = modeOf(an);
    return t(m === "couple" ? ("cp.tier." + an.tier) : ("cp.tier." + m + "." + an.tier), lang);
  }
  function summaryText(an, lang) {
    var m = modeOf(an);
    var na = an.a.name || t("cp.person.a", lang);
    var nb = an.b ? (an.b.name || t("cp.person.b", lang)) : "";
    var key = m === "couple" ? ("cp.sum." + an.tier) : ("cp.msum." + m + "." + an.tier);
    return fmt(t(key, lang), { a: na, b: nb });
  }

  /* ── 계산 · 렌더 ── */
  function computeAndRender(opts) {
    opts = opts || {};
    var msg = $("cpMsg");
    var mode = state.mode;
    var aIn = readFormPerson("a"), bIn = readFormPerson("b");
    if (!aIn.birth || (mode !== "career" && !bIn.birth)) {
      if (!opts.silent) {
        msg.className = "form-msg err";
        msg.textContent = t(mode === "career" && !aIn.birth ? "cp.msg.need.career" : "cp.msg.need");
      }
      return false;
    }
    var ra = E.computePerson(aIn);
    var rb = (mode === "career") ? null : E.computePerson(bIn);
    var bad = null;
    if (!ra.ok) bad = ra.error;
    else if (rb && !rb.ok) bad = rb.error;
    if (bad) {
      if (!opts.silent) {
        msg.className = "form-msg err";
        msg.textContent = t(bad);
      }
      return false;
    }
    // 기기에 기억 (처음 1회 입력하면 다음부턴 자동 입력)
    saveMem({ a: aIn, b: bIn, mode: mode });

    state.an = (mode === "career") ? E.analyzeCareer(ra.person) : E.analyze(ra.person, rb.person, mode);
    if (!opts.silent) { msg.className = "form-msg ok"; msg.textContent = ""; }
    renderResult(state.an);
    return true;
  }

  function personCard(p, role, fallbackName) {
    var card = el("div", "cp-pcard " + (role === "a" ? "is-a" : "is-b"));
    var head = el("div", "cp-pcard-head");
    head.appendChild(el("div", "cp-pcard-name", p.name || fallbackName));
    head.appendChild(el("div", "cp-pcard-sub", (role === "a" ? t("cp.person.a") : t("cp.person.b"))));
    card.appendChild(head);

    var sub = "☀️ " + p.solar.y + "-" + E.pad2(p.solar.m) + "-" + E.pad2(p.solar.d);
    if (p.hour !== null && p.hour !== undefined) sub += " · " + E.pad2(p.hour) + ":00";
    card.appendChild(el("div", "cp-pcard-sub", sub));
    if (p.converted && p.lunar) {
      card.appendChild(el("div", "cp-pcard-sub", "🌙 " + fmt(t("cp.converted"), {
        l: p.lunar.y + "-" + E.pad2(p.lunar.m) + "-" + E.pad2(p.lunar.d) + (p.lunar.leap ? " " + t("cp.leap.short") : ""),
        s: p.solar.y + "-" + E.pad2(p.solar.m) + "-" + E.pad2(p.solar.d)
      })));
    }

    var meta = el("div", "cp-meta-row");
    meta.appendChild(el("span", "cp-chip cp-chip-teal", t("cp.zodiac") + " · " + p.year.animal + "띠 (" + p.year.ganji + ")"));
    meta.appendChild(el("span", "cp-chip", t("cp.ilgan") + " · " + p.day.hanja + " (" + E.OH_NAME[p.ilganOH] + ")"));
    card.appendChild(meta);

    var grid = el("div", "cp-pillars");
    [["cp.yp", p.year, false], ["cp.mp", p.month, false], ["cp.dp", p.day, true], ["cp.hp", p.hourPillar, false]].forEach(function (row) {
      var cell = el("div", "cp-pillar" + (row[2] ? " is-day" : "") + (row[1] ? "" : " is-empty"));
      cell.appendChild(el("span", "cp-pillar-label", t(row[0])));
      if (row[1]) {
        cell.appendChild(el("span", "cp-pillar-hanja", row[1].hanja));
        cell.appendChild(el("span", "cp-pillar-ko", row[1].ganji));
      } else {
        cell.appendChild(el("span", "cp-pillar-hanja", "—"));
        cell.appendChild(el("span", "cp-pillar-ko", t("cp.nohour.short")));
        cell.title = t("cp.nohour");
      }
      grid.appendChild(cell);
    });
    card.appendChild(grid);

    // 오행 균형
    var oh = el("div", "cp-oh");
    oh.appendChild(el("p", "cp-oh-title", t("cp.oh")));
    var max = 0;
    p.elements.forEach(function (c) { if (c > max) max = c; });
    for (var i = 0; i < 5; i++) {
      var row = el("div", "cp-oh-row");
      row.appendChild(el("span", "cp-oh-name", t("cp.oh." + i)));
      var track = el("span", "cp-oh-track");
      var fill = el("span", "cp-oh-fill cp-oh-" + i);
      fill.style.width = (max ? Math.round(p.elements[i] / max * 100) : 0) + "%";
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el("span", "cp-oh-count", String(p.elements[i])));
      oh.appendChild(row);
    }
    card.appendChild(oh);
    return card;
  }

  function scorePanel(an) {
    var panel = el("div", "cp-score-panel");
    var main = el("div", "cp-score-main");
    var ring = el("div", "cp-score-ring");
    var ringIn = el("div");
    ringIn.appendChild(el("div", "cp-score-num", String(an.score)));
    ringIn.appendChild(el("div", "cp-score-unit", scoreLabel(an)));
    ring.appendChild(ringIn);
    main.appendChild(ring);

    var info = el("div", "cp-score-info");
    var m = modeOf(an);
    info.appendChild(el("p", "cp-score-label", "100" + t("cp.point") + " · " + scoreLabel(an) + (m === "couple" ? "" : " · " + t("cp.mode." + m))));
    info.appendChild(el("p", "cp-tier", tierText(an)));

    var kwRow = el("div", "cp-kw-row");
    kwRow.appendChild(el("span", "cp-kw", "🏷️ " + t("cp.keywords")));
    an.keywords.forEach(function (k) { kwRow.appendChild(el("span", "cp-kw", "#" + t("cp.kw." + k))); });
    info.appendChild(kwRow);

    info.appendChild(el("p", "cp-summary", summaryText(an)));
    main.appendChild(info);
    panel.appendChild(main);

    var bd = el("div", "cp-breakdown");
    if (an.career) {
      bd.appendChild(el("p", "cp-breakdown-title", t("cp.career.tg.title")));
      var tgRow = el("div", "cp-bd-row");
      var pc = an.profile;
      TG_KEYS.forEach(function (g) {
        var chip = el("span", "cp-bd mid");
        chip.appendChild(el("span", "", t("cp.career.tg." + g)));
        chip.appendChild(el("b", "", " " + pc.tgPct[g] + "%"));
        tgRow.appendChild(chip);
      });
      bd.appendChild(tgRow);
    } else {
      bd.appendChild(el("p", "cp-breakdown-title", t("cp.breakdown")));
      var bdRow = el("div", "cp-bd-row");
      an.items.forEach(function (it) {
        var sign = it.delta > 0 ? "+" + it.delta : (it.delta < 0 ? "−" + Math.abs(it.delta) : "0");
        var chip = el("span", "cp-bd " + it.kind);
        chip.appendChild(el("span", "", t(it.key)));
        chip.appendChild(el("b", "", sign));
        bdRow.appendChild(chip);
      });
      bd.appendChild(bdRow);
    }
    panel.appendChild(bd);
    panel.appendChild(el("p", "cp-score-note", an.career ? t("cp.score.note.career") : t("cp.score.note")));
    return panel;
  }

  /* 종류별 핵심 분석 카드 (무료) */
  function insightCard(an) {
    var card = el("div", "cp-insight");
    var head = el("div", "cp-insight-head");
    head.appendChild(el("h3", "", "🔎 " + t("cp.insight.h")));
    head.appendChild(el("span", "cp-chip cp-chip-teal", t("cp.mode." + modeOf(an))));
    card.appendChild(head);
    var ul = el("ul", "cp-insight-list");
    (an.insight || []).forEach(function (line) { ul.appendChild(el("li", "", line)); });
    card.appendChild(ul);
    card.appendChild(el("p", "cp-insight-note", t("cp.insight.note")));
    return card;
  }

  /* 🧭 나 × 직업 · 적성 모드 — 무료 추천 분야 Top 5 카드 */
  function careerTop5(an) {
    var card = el("div", "cp-career");
    card.appendChild(el("h3", "", "🗺️ " + t("cp.career.top5")));
    card.appendChild(el("p", "cp-career-sub", t("cp.career.top5.sub")));
    var list = el("ol", "cp-job-list");
    an.top.forEach(function (job, i) {
      var li = el("li", "cp-job cp-job-" + (i + 1));
      li.appendChild(el("span", "cp-job-rank", String(i + 1)));
      var mainBox = el("div", "cp-job-main");
      var titleRow = el("div", "cp-job-title-row");
      titleRow.appendChild(el("span", "cp-job-emoji", job.emoji));
      titleRow.appendChild(el("strong", "cp-job-name", job.ko));
      titleRow.appendChild(el("span", "cp-job-score", job.score + "% " + t("cp.career.match")));
      mainBox.appendChild(titleRow);
      var bar = el("div", "cp-job-bar");
      var fill = el("span", "cp-job-fill");
      fill.style.width = Math.max(0, Math.min(100, job.score)) + "%";
      bar.appendChild(fill);
      mainBox.appendChild(bar);
      mainBox.appendChild(el("p", "cp-job-tag", job.tag));
      li.appendChild(mainBox);
      list.appendChild(li);
    });
    card.appendChild(list);
    var pc = an.profile;
    var meta = el("p", "cp-career-meta");
    meta.textContent = "🧬 " + t("cp.career.strength") + ": " + t("cp.career.st." + pc.strength) + " (" + pc.strengthPct + "%) · " + t("cp.career.favor") + ": " + t("cp.oh." + pc.favor[0]);
    card.appendChild(meta);
    return card;
  }

  function isPaymentConfigured() {
    return /^https?:\/\//i.test(String(PAYMENT_CONFIG.paymentLinkUrl || "").trim());
  }

  function lockedBox(an) {
    var box = el("div", "cp-locked");
    var head = el("div", "cp-locked-head");
    head.appendChild(el("h3", "", t("cp.lock.h")));
    head.appendChild(el("span", "cp-badge cp-badge-lock", t("cp.locked.badge")));
    box.appendChild(head);
    box.appendChild(el("p", "cp-locked-lead", t("cp.lock.lead")));

    var grid = el("div", "cp-lock-grid");
    var lm = modeOf(an);
    for (var i = 1; i <= 5; i++) {
      var it = el("div", "cp-lock-item");
      it.appendChild(el("span", "cp-lock-tag", "🔒 " + t("cp.pay.price")));
      var titleKey, descKey;
      if (lm === "couple") {
        titleKey = i <= 4 ? ("cp.lock." + i + "t") : "cp.sec.couple.5";
        descKey = i <= 4 ? ("cp.lock." + i + "d") : "cp.lock.g5";
      } else {
        titleKey = "cp.sec." + lm + "." + i;
        descKey = "cp.lock.g" + i;
      }
      it.appendChild(el("h4", "", t(titleKey)));
      it.appendChild(el("p", "", t(descKey)));
      grid.appendChild(it);
    }
    box.appendChild(grid);

    var pay = el("div", "cp-paybox");
    var info = el("div", "cp-pay-info");
    info.appendChild(el("strong", "", t("cp.pay.h")));
    var price = el("div", "cp-price");
    price.appendChild(el("b", "", t("cp.pay.price")));
    price.appendChild(el("small", "", t("cp.pay.vat")));
    info.appendChild(price);
    pay.appendChild(info);

    var btn = el("button", "btn btn-amber cp-pay-btn", t("cp.pay.btn"));
    btn.type = "button";
    btn.id = "cpPayBtn";
    btn.addEventListener("click", openPayModal);
    pay.appendChild(btn);

    var ready = isPaymentConfigured();
    var note = el("p", "cp-paynote" + (ready ? " is-ready" : ""), ready ? t("cp.pay.ready") : t("cp.pay.notready"));
    pay.appendChild(note);

    var rf = el("p", "cp-payrefund");
    var a = el("a", "", t("cp.pay.refund"));
    a.href = "#refund";
    rf.appendChild(a);
    pay.appendChild(rf);

    box.appendChild(pay);

    // 운영자 확인 코드 (결제 확인 후 운영자가 알려 준 코드로 열기 — 해시만 보관)
    if ((PAYMENT_CONFIG.manualCodesSha256 || []).length) {
      var det = el("details", "cp-code-box");
      det.appendChild(el("summary", "", t("cp.code.summary")));
      var row = el("div", "cp-code-row");
      var inp = el("input");
      inp.type = "text"; inp.id = "cpCodeInput"; inp.maxLength = 24; inp.autocomplete = "off";
      inp.placeholder = t("cp.code.ph"); inp.setAttribute("aria-label", t("cp.code.ph"));
      var cbtn = el("button", "btn btn-light btn-sm", t("cp.code.btn"));
      cbtn.type = "button"; cbtn.id = "cpCodeBtn";
      var cout = el("p", "form-msg"); cout.id = "cpCodeMsg"; cout.setAttribute("role", "status");
      cbtn.addEventListener("click", function () {
        cout.className = "form-msg"; cout.textContent = "";
        checkManualCode(inp.value).then(function (ok) {
          if (ok) {
            state.paid = true;
            state.verifiedMsg = t("cp.code.ok");
            renderResult(state.an);
            var m = $("cpMsg"); if (m) { m.className = "form-msg ok"; m.textContent = t("cp.code.ok"); }
          } else {
            cout.className = "form-msg err";
            cout.textContent = t("cp.code.fail");
          }
        });
      });
      row.appendChild(inp); row.appendChild(cbtn);
      det.appendChild(row); det.appendChild(cout);
      box.appendChild(det);
    }
    return box;
  }

  function shareText(an) {
    var m = modeOf(an);
    var na = an.a.name || t("cp.person.a");
    var lines = ["🔮 " + t("cp.h1"), t("cp.share.mode") + ": " + t("cp.mode." + m)];
    if (m === "career") {
      lines.push(na + " · " + t("cp.dp") + " " + an.a.day.ganji + " · " + t("cp.ilgan") + " " + an.a.day.hanja + " (" + E.OH_NAME[an.a.ilganOH] + ")");
      lines.push(t("cp.career.top5") + ": " + an.top.map(function (j, i) { return (i + 1) + ". " + j.ko + " " + j.score + "%"; }).join(" / "));
    } else {
      var nb = an.b.name || t("cp.person.b");
      lines.push(na + " · " + t("cp.yp") + " " + an.a.year.ganji + "(" + an.a.year.animal + ") · " + t("cp.dp") + " " + an.a.day.ganji);
      lines.push(nb + " · " + t("cp.yp") + " " + an.b.year.ganji + "(" + an.b.year.animal + ") · " + t("cp.dp") + " " + an.b.day.ganji);
    }
    lines.push(scoreLabel(an) + " " + an.score + t("cp.point") + " — " + tierText(an));
    lines.push(t("cp.keywords") + ": " + an.keywords.map(function (k) { return "#" + t("cp.kw." + k); }).join(" "));
    lines.push(summaryText(an));
    lines.push("culture.dangttuk.kr/compatibility.html" + (m === "couple" ? "" : "?mode=" + m));
    return lines.join("\n");
  }

  function copyText(txt, onDone) {
    function fb() {
      var ta = document.createElement("textarea");
      ta.value = txt;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      onDone(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { onDone(true); }, fb);
    } else fb();
  }

  function paidBox(an) {
    var box = el("div", "cp-paid");
    var head = el("div", "cp-paid-head");
    head.appendChild(el("h3", "", t("cp.paid.h")));
    head.appendChild(el("span", "cp-badge cp-badge-free", "✅ " + (state.orderId ? t("cp.modal.order") + " " + state.orderId : t("cp.free.badge"))));
    box.appendChild(head);
    box.appendChild(el("p", "cp-paid-note", t("cp.paid.note")));

    var rep = E.buildReport(an);
    rep.sections.forEach(function (sec, idx) {
      var s = el("div", "cp-paid-sec");
      s.appendChild(el("h4", "", t(sec.key)));
      sec.paras.forEach(function (para) { s.appendChild(el("p", "", para)); });
      box.appendChild(s);
      if (idx === rep.sections.length - 1) box.appendChild(shareCard(an, rep));
    });

    var actions = el("div", "cp-paid-actions");
    var btn = el("button", "btn btn-light btn-sm", t("cp.paid.copy"));
    btn.type = "button";
    var toast = el("p", "cp-toast");
    toast.setAttribute("role", "status");
    btn.addEventListener("click", function () {
      copyText(shareText(an), function (ok) { toast.textContent = ok ? t("cp.paid.copied") : t("cp.paid.copyfail"); });
    });
    actions.appendChild(btn);
    box.appendChild(actions);
    box.appendChild(toast);
    return box;
  }

  function shareCard(an, rep) {
    var card = el("div", "cp-share-card");
    var top = el("div", "cp-share-top");
    var sc = el("div", "cp-share-score");
    sc.appendChild(el("span", "", scoreLabel(an) + " "));
    var b = el("b", "", String(an.score));
    sc.appendChild(b);
    sc.appendChild(el("span", "", t("cp.point")));
    top.appendChild(sc);
    top.appendChild(el("span", "cp-chip", t("cp.mode." + modeOf(an))));
    top.appendChild(el("span", "cp-chip", tierText(an)));
    card.appendChild(top);
    card.appendChild(el("p", "cp-share-line", "👤 " + rep.shareCard.aLine));
    card.appendChild(el("p", "cp-share-line", (an.career ? "🗺️ " : "💫 ") + rep.shareCard.bLine));

    LANGS.forEach(function (code) {
      var row = el("div", "cp-lang-row");
      row.appendChild(el("span", "cp-lang-code", LANG_SHORT[code]));
      row.appendChild(el("span", "cp-lang-tier", tierText(an, code)));
      row.appendChild(el("span", "cp-lang-kw", an.keywords.map(function (k) { return "#" + t("cp.kw." + k, code); }).join(" ")));
      card.appendChild(row);
    });

    var gr = el("div", "cp-greet-row");
    E.GREETINGS.forEach(function (g) { gr.appendChild(el("span", "cp-greet", g.flag + " " + g.text)); });
    card.appendChild(gr);
    return card;
  }

  function renderResult(an) {
    var host = $("cpResult");
    host.innerHTML = "";
    $("compat-result").hidden = false;

    var top = el("div", "cp-result-top");
    top.appendChild(el("span", "cp-badge cp-badge-free", "🎁 " + t("cp.free.badge")));
    top.appendChild(el("span", "cp-badge cp-badge-mode", t("cp.mode." + modeOf(an))));
    if (an.career) top.appendChild(el("span", "cp-badge cp-badge-lock", t("cp.career.top5")));
    host.appendChild(top);

    if (an.career) {
      host.appendChild(personCard(an.a, "a", t("cp.person.a.career")));
      host.appendChild(scorePanel(an));
      host.appendChild(careerTop5(an));
      host.appendChild(insightCard(an));
    } else {
      var pair = el("div", "cp-pair-cards");
      pair.appendChild(personCard(an.a, "a", t("cp.person.a")));
      pair.appendChild(personCard(an.b, "b", t("cp.person.b")));
      host.appendChild(pair);
      host.appendChild(scorePanel(an));
      host.appendChild(insightCard(an));
    }

    if (an.a.boundary || (an.b && an.b.boundary)) host.appendChild(el("p", "cp-boundary", "⚠️ " + t("cp.boundary")));

    if (state.paid) host.appendChild(paidBox(an));
    else host.appendChild(lockedBox(an));

    if (state.verifiedMsg) {
      var m = $("cpMsg");
      m.className = "form-msg " + (state.paid ? "ok" : "err");
      m.textContent = state.verifiedMsg;
    }
  }

  /* ── 결제 모달 ── */
  function buildOrderId() {
    var d = new Date();
    var stamp = String(d.getFullYear()).slice(2) + E.pad2(d.getMonth() + 1) + E.pad2(d.getDate()) + E.pad2(d.getHours()) + E.pad2(d.getMinutes()) + E.pad2(d.getSeconds());
    return PAYMENT_CONFIG.orderIdPrefix + stamp;
  }
  function buildPaymentUrl(orderId) {
    var base = PAYMENT_CONFIG.paymentLinkUrl;
    if (PAYMENT_CONFIG.appendOrderParams === false) return base; // 단순 결제링크: 주소 그대로
    var ret = PAYMENT_CONFIG.successReturnUrl || (location.origin + location.pathname);
    var fail = PAYMENT_CONFIG.failReturnUrl || ret;
    try {
      var u = new URL(base, location.href);
      u.searchParams.set("orderId", orderId);
      u.searchParams.set("amount", String(PAYMENT_CONFIG.priceKRW));
      u.searchParams.set("product", PAYMENT_CONFIG.productName);
      u.searchParams.set("returnUrl", ret);
      u.searchParams.set("failUrl", fail);
      return u.toString();
    } catch (e) {
      return base + (base.indexOf("?") >= 0 ? "&" : "?") + "orderId=" + encodeURIComponent(orderId);
    }
  }

  /* ── 운영자 확인 코드 (결제 확인 후 운영자가 알려 준 코드 → 해시 비교) ── */
  function sha256Hex(str) {
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      return window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      }).catch(function () { return ""; });
    }
    return Promise.resolve("");
  }
  function checkManualCode(code) {
    var c = String(code || "").trim().toUpperCase();
    var list = PAYMENT_CONFIG.manualCodesSha256 || [];
    if (!c || !list.length) return Promise.resolve(false);
    return sha256Hex(c).then(function (h) { return !!h && list.indexOf(h) >= 0; });
  }

  function openPayModal() {
    var modal = $("cpPayModal");
    renderPayModal();
    modal.hidden = false;
    document.body.classList.add("lb-open");
    var c = $("cpPayClose");
    if (c) c.focus();
  }
  function closePayModal() {
    $("cpPayModal").hidden = true;
    document.body.classList.remove("lb-open");
  }

  function renderPayModal() {
    var body = $("cpPayBody");
    body.innerHTML = "";
    var ready = isPaymentConfigured();

    if (!ready) {
      body.appendChild(el("h4", "", t("cp.modal.notready.h")));
      body.appendChild(el("p", "", t("cp.modal.notready.d")));
      var ol = el("ol", "cp-modal-list");
      ["cp.modal.li1", "cp.modal.li2", "cp.modal.li3"].forEach(function (k) { ol.appendChild(el("li", "", t(k))); });
      body.appendChild(ol);

      var price = el("div", "cp-modal-price");
      price.appendChild(el("span", "", t("cp.modal.price")));
      price.appendChild(el("b", "", t("cp.pay.price")));
      body.appendChild(price);

      var rf = el("p", "");
      var a = el("a", "", t("cp.pay.refund"));
      a.href = "#refund";
      a.addEventListener("click", function () { closePayModal(); });
      rf.appendChild(a);
      body.appendChild(rf);

      body.appendChild(el("p", "cp-modal-secure", t("cp.modal.secure")));

      var act = el("div", "cp-modal-actions");
      var close = el("button", "btn btn-light", t("cp.modal.close"));
      close.type = "button";
      close.addEventListener("click", closePayModal);
      act.appendChild(close);
      body.appendChild(act);
      return;
    }

    // 결제 링크가 연결된 경우: 확인 화면 → PG 결제 페이지로 이동
    var orderId = state.orderId || buildOrderId();
    state.orderId = orderId;
    body.appendChild(el("h4", "", t("cp.modal.ready.h")));
    body.appendChild(el("p", "", t("cp.modal.ready.d")));
    var ol2 = el("ol", "cp-modal-list");
    ["cp.modal.ready.li1", "cp.modal.ready.li2", "cp.modal.ready.li3"].forEach(function (k) { ol2.appendChild(el("li", "", t(k))); });
    body.appendChild(ol2);
    body.appendChild(el("p", "cp-modal-order", t("cp.modal.ref") + ": " + orderId));

    var price2 = el("div", "cp-modal-price");
    price2.appendChild(el("span", "", t("cp.modal.price")));
    price2.appendChild(el("b", "", t("cp.pay.price")));
    body.appendChild(price2);

    var act2 = el("div", "cp-modal-actions");
    var go = el("a", "btn btn-amber", t("cp.modal.goto"));
    go.href = buildPaymentUrl(orderId);
    go.target = "_blank";
    go.rel = "noopener";
    act2.appendChild(go);
    var close2 = el("button", "btn btn-light", t("cp.modal.close"));
    close2.type = "button";
    close2.addEventListener("click", closePayModal);
    act2.appendChild(close2);
    body.appendChild(act2);

    var rf2 = el("p", "");
    var ra2 = el("a", "", t("cp.pay.refund"));
    ra2.href = "#refund";
    ra2.addEventListener("click", function () { closePayModal(); });
    rf2.appendChild(ra2);
    body.appendChild(rf2);
    body.appendChild(el("p", "cp-modal-secure", t("cp.modal.secure")));
  }

  function verifyPayment(orderId) {
    if (!/^https?:\/\//i.test(PAYMENT_CONFIG.verifyUrl || "")) return Promise.resolve({ ok: false, reason: "no-verify" });
    var u = PAYMENT_CONFIG.verifyUrl + (PAYMENT_CONFIG.verifyUrl.indexOf("?") >= 0 ? "&" : "?") +
      "orderId=" + encodeURIComponent(orderId || "") + "&amount=" + PAYMENT_CONFIG.priceKRW;
    return fetch(u, { method: "GET", credentials: "omit", cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) { return { ok: !!(j && (j.ok === true || j.verified === true)), raw: j }; })
      .catch(function () { return { ok: false, reason: "network" }; });
  }

  function handleReturn() {
    var q = new URLSearchParams(location.search);
    var flag = q.get("paid") || q.get("status") || q.get("success") || "";
    var isPaid = flag === "1" || flag.toLowerCase() === "true" || flag.toLowerCase() === "paid";
    var order = q.get("order") || q.get("orderId") || q.get("order_id") || "";
    if (!isPaid && !order) return;
    state.orderId = order || state.orderId;
    if (!isPaid) return;

    if (!/^https?:\/\//i.test(PAYMENT_CONFIG.verifyUrl || "")) {
      // 검증 서버가 없으면 절대 잠금 해제하지 않음 (정직한 안내만)
      state.paid = false;
      state.verifiedMsg = t("cp.ret.unverified");
      if (state.an) renderResult(state.an);
      return;
    }
    state.verifiedMsg = t("cp.ret.verifying");
    if (state.an) renderResult(state.an);
    verifyPayment(state.orderId).then(function (res) {
      if (res.ok) {
        state.paid = true;
        state.verifiedMsg = t("cp.ret.ok");
      } else {
        state.paid = false;
        state.verifiedMsg = t("cp.ret.fail");
      }
      if (state.an) renderResult(state.an);
    });
  }

  /* ── 궁합 종류(모드) 전환 ── */
  function resolveMode() {
    var q = new URLSearchParams(location.search);
    var qm = String(q.get("mode") || "").toLowerCase();
    if (MODES.indexOf(qm) >= 0) return qm;
    var mem = loadMem();
    if (mem && MODES.indexOf(mem.mode) >= 0) return mem.mode;
    return "couple";
  }
  function isReadyForMode() {
    var aOk = !!$("aBirth").value;
    if (state.mode === "career") return aOk;
    return aOk && !!$("bBirth").value;
  }
  function updateModeChrome() {
    var mode = state.mode;
    var tabs = document.querySelectorAll("#cpModeTabs .cp-mode-tab");
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute("data-cp-mode") === mode;
      tabs[i].classList.toggle("is-active", on);
      tabs[i].setAttribute("aria-selected", on ? "true" : "false");
      tabs[i].setAttribute("tabindex", on ? "0" : "-1");
    }
    var bCard = $("cpPersonB");
    if (bCard) bCard.hidden = (mode === "career");
    function setI18n(id, key) {
      var node = $(id);
      if (!node) return;
      node.setAttribute("data-i18n", key);
      node.textContent = t(key);
    }
    setI18n("cpModeLead", "cp.mode.lead." + mode);
    setI18n("formH", mode === "career" ? "cp.form.h.career" : "cp.form.h");
    setI18n("formLead", mode === "career" ? "cp.form.lead.career" : "cp.form.lead");
    setI18n("cpPersonALabel", mode === "career" ? "cp.person.a.career" : "cp.person.a");
    setI18n("cpGo", mode === "career" ? "cp.go.career" : "cp.go");
    setI18n("cpResultLead", mode === "career" ? "cp.result.lead.career" : "cp.result.lead");
  }
  function refreshForMode() {
    if (!isReadyForMode()) {
      $("compat-result").hidden = true;
      $("cpResult").innerHTML = "";
      state.an = null;
      return;
    }
    computeAndRender({ silent: true });
  }
  function setMode(mode, opts) {
    if (MODES.indexOf(mode) < 0) mode = "couple";
    opts = opts || {};
    var changed = state.mode !== mode;
    state.mode = mode;
    updateModeChrome();
    if (opts.skipRefresh) return;
    if (changed || opts.force) refreshForMode();
  }

  /* ── 초기화 ── */
  function boot() {
    var form = $("compatForm");
    if (!form) return;

    ["a", "b"].forEach(function (role) {
      var cal = $(role + "Cal");
      if (cal) cal.addEventListener("change", function () { setLeapVisibility(role); });
    });

    // 1) URL 쿼리 → 기기 기억 → 프로필 순으로 자동 채우기
    var resolved = resolvePeople();
    setFormPerson("a", resolved.a);
    setFormPerson("b", resolved.b);
    if (resolved.touched) $("cpAutoNote").hidden = false;

    // 1-2) 궁합 종류 초기값 (URL ?mode= → 기기 기억 → 부부·연인)
    setMode(resolveMode(), { skipRefresh: true });

    // 1-3) 궁합 종류 탭 클릭 → 즉시 다시 계산
    var tabsHost = $("cpModeTabs");
    if (tabsHost) {
      tabsHost.addEventListener("click", function (ev) {
        var btn = ev.target;
        while (btn && btn !== tabsHost && !(btn.getAttribute && btn.getAttribute("data-cp-mode"))) btn = btn.parentNode;
        if (btn && btn !== tabsHost && btn.getAttribute) setMode(btn.getAttribute("data-cp-mode"));
      });
    }

    // 2) 제출
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      computeAndRender({ silent: false });
      var res = $("compat-result");
      if (res && !res.hidden) {
        try { res.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
      }
    });

    // 3) 입력 지우기
    $("cpClear").addEventListener("click", function () {
      ["a", "b"].forEach(function (role) {
        $(role + "Name").value = "";
        $(role + "Birth").value = "";
        $(role + "Cal").value = "solar";
        $(role + "Leap").checked = false;
        $(role + "Time").value = "";
        $(role + "Gender").value = "";
        setLeapVisibility(role);
      });
      $("cpMsg").textContent = "";
      $("cpMsg").className = "form-msg";
      $("compat-result").hidden = true;
      $("cpResult").innerHTML = "";
      state.an = null;
      state.verifiedMsg = "";
    });

    // 4) 기기 기억 지우기
    $("cpForget").addEventListener("click", function () {
      try { localStorage.removeItem(MEM_KEY); } catch (e) {}
      $("cpAutoNote").hidden = true;
      var msg = $("cpMsg");
      msg.className = "form-msg ok";
      msg.textContent = t("cp.forgotten");
    });

    // 5) 결제 모달 닫기
    $("cpPayClose").addEventListener("click", closePayModal);
    $("cpPayModal").addEventListener("click", function (ev) {
      if (ev.target && ev.target.getAttribute && ev.target.getAttribute("data-cp-modal-close") !== null) closePayModal();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !$("cpPayModal").hidden) closePayModal();
    });

    // 6) 언어 바뀌면 결과·모달 다시 그리기
    document.addEventListener("gcc:langchange", function () {
      updateModeChrome();
      if (state.an) {
        state.verifiedMsg = state.paid ? t("cp.ret.ok") : (state.verifiedMsg ? state.verifiedMsg : "");
        renderResult(state.an);
      }
      if (!$("cpPayModal").hidden) renderPayModal();
    });

    // 7) 입력할 사람 정보가 모두 있으면 열자마자 바로 계산 (직업 모드는 나 한 명만)
    if (isReadyForMode()) {
      var ok = computeAndRender({ silent: true });
      if (ok && resolved.fromQuery) {
        try { $("compat-result").scrollIntoView({ behavior: "auto", block: "start" }); } catch (e) {}
      }
    }

    // 8) 결제 후 돌아온 경우 검증
    handleReturn();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* 테스트·확장용으로 공개 (PAYMENT_CONFIG 는 실제 결제 연결 시 이 파일에서 수정) */
  window.GCC_COMPAT_UI = { config: PAYMENT_CONFIG, state: state, compute: computeAndRender, render: renderResult, openPay: openPayModal, closePay: closePayModal, handleReturn: handleReturn, verify: verifyPayment, buildUrl: buildPaymentUrl, checkCode: checkManualCode, setMode: setMode, modes: MODES };
})();
