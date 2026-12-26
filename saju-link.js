/* 글로벌 인연 — 🔮 2027 신년운세·사주(waju.html) 바로가기 링크 (index.html · video.html · compatibility.html 공용)
 *  이 기기의 사이트 프로필(localStorage: gcc_profiles_v1)에 생년월일이 있으면
 *  saju.html?b=YYYY-MM-DD&t=HH:MM&g=M|F&n=이름 으로 미리 채워 연다.
 *  · 값이 없는 항목은 아예 넣지 않는다(임의 생년월일을 만들어 넣지 않음).
 */
(function () {
  "use strict";
  var PROFILES_KEY = "gcc_profiles_v1";
  var DEFAULT_TARGET = "saju.html";

  function loadProfiles() {
    try {
      var a = JSON.parse(localStorage.getItem(PROFILES_KEY) || "[]");
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function normBirth(v) {
    var m = /^(\d{4})[-./]?(\d{1,2})[-./]?(\d{1,2})$/.exec(String(v || "").trim());
    return m ? m[1] + "-" + pad2(+m[2]) + "-" + pad2(+m[3]) : "";
  }
  function birthTimeHH(v) {
    if (v === null || v === undefined || v === "") return "";
    var m = /^(\d{1,2})/.exec(String(v));
    if (!m) return "";
    var n = +m[1];
    return (n >= 0 && n <= 23) ? pad2(n) + ":00" : "";
  }
  function genderG(v) {
    v = String(v || "").toLowerCase();
    if (v === "f" || v === "female" || v === "여" || v === "여성") return "F";
    if (v === "m" || v === "male" || v === "남" || v === "남성") return "M";
    return "";
  }
  function latestProfile() {
    var ps = loadProfiles();
    return ps.length ? ps[ps.length - 1] : null;
  }
  function buildHref(base, p) {
    var q = [];
    if (p) {
      var b = normBirth(p.birth || p.birthdate || p.birthDate);
      if (b) q.push("b=" + encodeURIComponent(b));
      var t = birthTimeHH(p.birthTime !== undefined ? p.birthTime : p.time);
      if (t) q.push("t=" + encodeURIComponent(t));
      var g = genderG(p.gender);
      if (g) q.push("g=" + g);
      var n = String(p.nick || p.name || "").slice(0, 20);
      if (n) q.push("n=" + encodeURIComponent(n));
    }
    return base + (q.length ? ("?" + q.join("&")) : "");
  }
  function decorate() {
    var p = latestProfile();
    var links = document.querySelectorAll("a.js-saju-link");
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var base = a.getAttribute("data-href");
      if (!base) { base = a.getAttribute("href") || DEFAULT_TARGET; a.setAttribute("data-href", base); }
      a.setAttribute("href", buildHref(base, p));
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", decorate);
  else decorate();
  window.addEventListener("storage", decorate);
})();
