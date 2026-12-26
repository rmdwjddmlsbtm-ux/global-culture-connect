/* 글로벌 인연 — 🔮 궁합보기 바로가기 링크 (video.html · index.html 공용)
 *  이 기기의 localStorage(gcc_profiles_v1 · gcc_compat_people_v1)에 저장된
 *  본인/상대 프로필을 compatibility.html 쿼리 파라미터로 붙여 새 탭에서 엽니다.
 *  · 값이 없는 항목은 아예 넣지 않습니다(임의 생년월일을 만들어 넣지 않음).
 *  · a(첫 번째 사람) = 궁합 입력 기억의 a → 사이트 프로필의 가장 최근 카드(내 프로필)
 *  · b(두 번째 사람) = 궁합 입력 기억의 b → 사이트 프로필의 직전 카드(생년월일이 다를 때만 '상대'로 간주)
 */
(function () {
  "use strict";
  var MEM_KEY = "gcc_compat_people_v1";
  var PROFILES_KEY = "gcc_profiles_v1";
  var TARGET = "compatibility.html";

  function loadJSON(key, def) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || "null");
      return v === null || v === undefined ? def : v;
    } catch (e) { return def; }
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function normBirth(v) {
    var m = /^(\d{4})[-./]?(\d{1,2})[-./]?(\d{1,2})$/.exec(String(v || "").trim());
    return m ? m[1] + "-" + pad2(+m[2]) + "-" + pad2(+m[3]) : "";
  }
  function normTime(v) {
    if (v === null || v === undefined || v === "") return "";
    var m = /^(\d{1,2})/.exec(String(v));
    if (!m) return "";
    var n = +m[1];
    return (n >= 0 && n <= 23) ? String(n) : "";
  }
  function emptyPerson() { return { name: "", birth: "", cal: "solar", leap: false, time: "", gender: "" }; }
  function fromProfile(p) {
    if (!p) return null;
    return {
      name: String(p.nick || p.name || "").slice(0, 20),
      birth: normBirth(p.birth || p.birthdate || p.birthDate || ""),
      cal: (p.birthCal === "lunar") ? "lunar" : "solar",
      leap: !!p.leap,
      time: normTime(p.birthTime !== undefined ? p.birthTime : p.time),
      gender: String(p.gender || "")
    };
  }
  function fromMem(p) {
    if (!p) return null;
    return {
      name: String(p.name || "").slice(0, 20),
      birth: normBirth(p.birth),
      cal: p.cal === "lunar" ? "lunar" : "solar",
      leap: !!p.leap,
      time: normTime(p.hour),
      gender: String(p.gender || "")
    };
  }
  function hasData(p) { return !!(p && (p.birth || p.name)); }
  /* 우선순위대로 빈 칸을 채워 합친다 */
  function blend(primary, secondary) {
    if (!primary) return secondary || emptyPerson();
    if (!secondary) return primary;
    var out = emptyPerson();
    ["name", "birth", "time", "gender"].forEach(function (k) { out[k] = primary[k] || secondary[k] || ""; });
    if (primary.birth) { out.cal = primary.cal; out.leap = primary.leap; }
    else { out.cal = secondary.cal; out.leap = secondary.leap; }
    if (out.cal !== "lunar") out.leap = false;
    return out;
  }

  function resolve() {
    var mem = loadJSON(MEM_KEY, {}) || {};
    var profs = loadJSON(PROFILES_KEY, []);
    if (!Array.isArray(profs)) profs = [];
    var latest = profs.length ? fromProfile(profs[profs.length - 1]) : null;
    var prev = profs.length > 1 ? fromProfile(profs[profs.length - 2]) : null;

    var ma = fromMem(mem.a), mb = fromMem(mem.b);

    // a: 궁합 입력 기억 a(생년월일 우선) + 최신 프로필
    var a = (ma && ma.birth) ? blend(ma, latest) : (latest && latest.birth ? blend(latest, ma) : blend(ma, latest));
    // b: 궁합 입력 기억 b → 직전 프로필(같은 사람의 중복 카드가 아닐 때만)
    var prevIsOther = !!(prev && prev.birth && (!a || !a.birth || prev.birth !== a.birth));
    var b = (mb && mb.birth) ? mb : (prevIsOther ? prev : mb);
    void hasData;
    return { a: hasData(a) ? a : null, b: hasData(b) ? b : null };
  }

  function buildCompatUrl(base) {
    var r = resolve();
    if (!r.a && !r.b) return base || TARGET;
    var q = new URLSearchParams();
    [["a", r.a], ["b", r.b]].forEach(function (pair) {
      var k = pair[0], p = pair[1];
      if (!p) return;
      if (p.name) q.set(k + "_name", p.name);
      if (p.birth) q.set(k + "_birth", p.birth);
      if (p.cal === "lunar") { q.set(k + "_cal", "lunar"); if (p.leap) q.set(k + "_leap", "1"); }
      if (p.time !== "" && p.time !== null && p.time !== undefined) q.set(k + "_time", String(p.time));
      if (p.gender) q.set(k + "_gender", p.gender);
    });
    var s = q.toString();
    if (!s) return base || TARGET;
    var target = base || TARGET;
    return target + (target.indexOf("?") >= 0 ? "&" : "?") + s;
  }

  function updateLinks() {
    var links = document.querySelectorAll("a.js-compat-link");
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var base = a.getAttribute("data-base") || TARGET;
      var url = buildCompatUrl(base);
      if (a.getAttribute("href") !== url) a.setAttribute("href", url);
    }
  }

  function boot() {
    updateLinks();
    // 클릭 직전 갱신 (새 탭 target=_blank 여도 href 가 바뀐 뒤 열림)
    document.addEventListener("click", function (ev) {
      var el = ev.target;
      while (el && el !== document) {
        if (el.tagName === "A" && el.classList && el.classList.contains("js-compat-link")) {
          updateLinks();
          return;
        }
        el = el.parentNode;
      }
    }, true);
    // 프로필 저장 직후에도 링크 갱신
    document.addEventListener("submit", function () { setTimeout(updateLinks, 0); }, true);
    window.addEventListener("pageshow", updateLinks);
    window.addEventListener("focus", updateLinks);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) updateLinks(); });
  }

  window.GCC_COMPAT_LINK = { build: buildCompatUrl, update: updateLinks, resolve: resolve };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
