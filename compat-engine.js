/* 글로벌 인연 — 육십갑자 궁합보기 계산 엔진 (순수 JavaScript · 외부 API 없음)
 *
 *  · 년주: 입춘(태양황경 315°) 절입 시각 기준 60갑자
 *  · 월주: 12절(입춘·경칩·청명·입하·망종·소서·입추·백로·한로·입동·대설·소한) 절입 시각 기준
 *  · 일주: 율리우스일(JD) 기준 60갑자 — 2000-01-01 = 戊午, 2024-01-01 = 甲子, 1900-01-01 = 甲戌 검증
 *  · 시주: 출생 시각(0~23시) 선택 시. 23시(子時) 이후는 관례상 다음 날 일주로 계산
 *  · 음력 → 양력: 한국천문연구원(KARI) 음양력 데이터(1900~2050) 기반 표
 *  · 절입 시각: Meeus 저정밀도 태양 황경식 + 뉴턴 반복(분 단위 근사, ΔT 무시)
 *
 *  이 파일은 DOM을 쓰지 않습니다. (브라우저에서는 window.GCC_COMPAT_ENGINE, 테스트에서는 module.exports)
 */
(function (root) {
  "use strict";

  /* ─────────── 기본 상수 ─────────── */
  var STEMS_KO = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  var STEMS_HANJA = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  var BRANCHES_KO = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
  var BRANCHES_HANJA = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  var ANIMALS_KO = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];

  /* 오행: 0=木 1=火 2=土 3=金 4=水  (상생 i→i+1, 상극 i→i+2) */
  var STEM_OH = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCH_OH = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var OH_KEYS = ["cp.oh.0", "cp.oh.1", "cp.oh.2", "cp.oh.3", "cp.oh.4"];

  /* 12절: 태양황경(도)과 대략적 월. index 0=입춘(寅月) … 11=소한(丑月) */
  var TERMS = [
    { lon: 315, month: 2, ko: "입춘" },
    { lon: 345, month: 3, ko: "경칩" },
    { lon: 15, month: 4, ko: "청명" },
    { lon: 45, month: 5, ko: "입하" },
    { lon: 75, month: 6, ko: "망종" },
    { lon: 105, month: 7, ko: "소서" },
    { lon: 135, month: 8, ko: "입추" },
    { lon: 165, month: 9, ko: "백로" },
    { lon: 195, month: 10, ko: "한로" },
    { lon: 225, month: 11, ko: "입동" },
    { lon: 255, month: 12, ko: "대설" },
    { lon: 285, month: 1, ko: "소한" }
  ];

  /* 한국천문연구원(KARI) 음양력 데이터 1900~2050
     비트: [15..4] 1~12월 큰달(30일)=1 / [19..16] 윤달(0=없음, 1~12) / [16]윤달 30일=1 */
  var LUNAR_BASE_YEAR = 1900;
  var LUNAR_INFO = [
    2197849277, 2193884334, 2194016855, 2197706061, 3267628326, 2194017685, 2197898837, 2193884522, 3267758509, 2197824861,
    2193884334, 2197842523, 3267627597, 2193886501, 2197839273, 2194017109, 3267626346, 2197826266, 2194016605, 2197845179,
    3267626139, 2193885771, 2197838667, 2193884841, 3267627732, 2197965749, 2193883830, 2194016603, 3271566647, 2193884311,
    2197710422, 2193886794, 3267759781, 2197903017, 2194015669, 2193883830, 3271637166, 2193885486, 2197912717, 2193886357,
    3267628362, 2197908874, 2194017129, 2194015597, 3271639643, 2193883741, 2193885485, 2197826859, 3267627669, 2197847381,
    2193886026, 2194017109, 3271644501, 2194015451, 2193883739, 2197895255, 3267626283, 2197850779, 2193884821, 2193884842,
    3271584490, 2194016949, 2193884342, 2197834414, 3267758679, 2193884455, 2197698342, 2194017685, 3271587509, 2193884522,
    2194016685, 2197837021, 3267626158, 2193885774, 2197835085, 2193886501, 3271593305, 2193886036, 2194017642, 2197907802,
    3267758427, 2193884315, 2197834395, 2193885771, 3271600935, 2193884837, 2193884884, 2197973877, 3267625654, 2194016603,
    2197836983, 2193884311, 3267626571, 2197698378, 2194017957, 2197849817, 3267757485, 2193883830, 2197838190, 2193885486,
    3267628182, 2197835413, 2193886538, 2194017701, 3271567189, 2193884524, 2197977787, 2193883741, 3267627309, 2197839019,
    2193885845, 2193886026, 3271637834, 2194017109, 2197853533, 2193884346, 3267758683, 2197837143, 2193884459, 2193885845,
    3271576469, 2193884842, 2194016981, 2197825205, 3267626166, 2197842542, 2194016855, 2193884455, 3271448230, 2194017683,
    2193884586, 2197830506, 3267758445, 2197861551, 2193884334, 2193885773, 3271650573, 2193886501, 2193886546, 2197839316,
    3267758954, 2194016621, 2197824859, 2193884315, 3271588439, 2193885771, 2193885989, 2197904165, 3267626708, 2194016986,
    2197895350
  ];

  function mod(a, n) { return ((a % n) + n) % n; }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  /* ─────────── 율리우스일 ─────────── */
  function gregToJDN(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var y2 = y + 4800 - a;
    var m2 = m + 12 * a - 3;
    return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 +
      Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
  }
  function jdnToGreg(jdn) {
    var a = jdn + 32044;
    var b = Math.floor((4 * a + 3) / 146097);
    var c = a - Math.floor(146097 * b / 4);
    var d2 = Math.floor((4 * c + 3) / 1461);
    var e = c - Math.floor(1461 * d2 / 4);
    var m = Math.floor((5 * e + 2) / 153);
    var day = e - Math.floor((153 * m + 2) / 5) + 1;
    var month = m + 3 - 12 * Math.floor(m / 10);
    var year = 100 * b + d2 - 4800 + Math.floor(m / 10);
    return { y: year, m: month, d: day };
  }
  function jdToDateTime(jd) {
    var z = Math.floor(jd + 0.5);
    var f = (jd + 0.5) - z;
    var g = jdnToGreg(z);
    var totalMin = Math.round(f * 24 * 60);
    var hour = Math.floor(totalMin / 60);
    var min = totalMin % 60;
    if (hour >= 24) { hour -= 24; var nx = jdnToGreg(z + 1); g = nx; }
    return { y: g.y, m: g.m, d: g.d, hour: hour, minute: min };
  }

  /* ─────────── 태양 황경(겉보기) ─────────── */
  function deg2rad(d) { return d * Math.PI / 180; }
  function sunLongitude(jde) {
    var T = (jde - 2451545.0) / 36525.0;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    var Mr = deg2rad(M);
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr) +
      (0.019993 - 0.000101 * T) * Math.sin(2 * Mr) +
      0.000289 * Math.sin(3 * Mr);
    var omega = 125.04 - 1934.136 * T;
    var lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(deg2rad(omega));
    return mod(lambda, 360);
  }

  var termCache = {};
  /* solarYear 기준 k번째 절(0=입춘 … 11=소한(다음 해 1월))의 KST 벽시계 JD */
  function solarTermJD(solarYear, k) {
    var key = solarYear + ":" + k;
    if (Object.prototype.hasOwnProperty.call(termCache, key)) return termCache[key];
    var t = TERMS[k];
    var yr = k === 11 ? solarYear + 1 : solarYear;
    var est = gregToJDN(yr, t.month, 6) - 0.5; // 대략 6일 정오 무렵
    // 뉴턴 반복: 황경이 목표에 닿는 순간
    var jd = est;
    for (var i = 0; i < 12; i++) {
      var lam = sunLongitude(jd);
      var diff = ((t.lon - lam + 540) % 360) - 180;
      jd += diff / 0.9856473;
      if (Math.abs(diff) < 0.0001) break;
    }
    var kstJD = jd + 9 / 24; // KST = UT + 9h (ΔT 무시)
    termCache[key] = kstJD;
    return kstJD;
  }

  /* ─────────── 60갑자 ─────────── */
  function pillarFromIndex(idx) {
    idx = mod(idx, 60);
    var s = idx % 10, b = idx % 12;
    return {
      index: idx,
      stem: s,
      branch: b,
      ganji: STEMS_KO[s] + BRANCHES_KO[b],
      hanja: STEMS_HANJA[s] + BRANCHES_HANJA[b],
      stemOH: STEM_OH[s],
      branchOH: BRANCH_OH[b],
      animal: ANIMALS_KO[b]
    };
  }
  function indexFromStemBranch(s, b) {
    for (var i = 0; i < 60; i++) if (i % 10 === s && i % 12 === b) return i;
    return 0;
  }

  /* 일주: JDN + 49 (mod 60). 2000-01-01(JDN 2451545) → 54 = 戊午 */
  function dayIndexFromJDN(jdn) { return mod(jdn + 49, 60); }
  function dayPillar(y, m, d, hour) {
    var jdn = gregToJDN(y, m, d);
    if (hour !== null && hour !== undefined && hour >= 23) jdn += 1; // 子時 다음 날
    return pillarFromIndex(dayIndexFromJDN(jdn));
  }

  /* ─────────── 음력 → 양력 ─────────── */
  var LUNAR_EPOCH_JDN = gregToJDN(1900, 1, 31); // 음력 1900-01-01 = 양력 1900-01-31
  function lunarData(y) {
    if (y < 1900 || y > 2050) return 0;
    return LUNAR_INFO[y - LUNAR_BASE_YEAR] || 0;
  }
  function lunarLeapMonth(y) { return (lunarData(y) >> 12) & 0xF; }
  function lunarMonthDays(y, m, isLeap) {
    var d = lunarData(y);
    if (isLeap) {
      if (lunarLeapMonth(y) !== m) return 0;
      return ((d >> 16) & 1) ? 30 : 29;
    }
    return ((d >> (12 - m)) & 1) ? 30 : 29;
  }
  function lunarToJDN(y, m, d, isLeap) {
    if (y < 1900 || y > 2050 || m < 1 || m > 12) return null;
    var leapM = lunarLeapMonth(y);
    if (isLeap && leapM !== m) return null;
    if (!isLeap && d > lunarMonthDays(y, m, false)) return null;
    if (isLeap && d > lunarMonthDays(y, m, true)) return null;
    if (d < 1) return null;
    var days = 0, yy, mm;
    for (yy = 1900; yy < y; yy++) {
      var lm = lunarLeapMonth(yy);
      for (mm = 1; mm <= 12; mm++) {
        days += lunarMonthDays(yy, mm, false);
        if (lm === mm) days += lunarMonthDays(yy, mm, true);
      }
    }
    for (mm = 1; mm < m; mm++) {
      days += lunarMonthDays(y, mm, false);
      if (leapM === mm) days += lunarMonthDays(y, mm, true);
    }
    if (isLeap) days += lunarMonthDays(y, m, false);
    days += d - 1;
    return LUNAR_EPOCH_JDN + days;
  }
  function lunarToSolar(y, m, d, isLeap) {
    var jdn = lunarToJDN(y, m, d, !!isLeap);
    if (jdn === null) return null;
    return jdnToGreg(jdn);
  }
  function solarToLunar(y, m, d) {
    var jdn = gregToJDN(y, m, d);
    var days = jdn - LUNAR_EPOCH_JDN;
    if (days < 0) return null;
    var yy, mm;
    for (yy = 1900; yy <= 2050; yy++) {
      var lm = lunarLeapMonth(yy);
      var yearDays = 0;
      for (mm = 1; mm <= 12; mm++) {
        yearDays += lunarMonthDays(yy, mm, false);
        if (lm === mm) yearDays += lunarMonthDays(yy, mm, true);
      }
      if (days < yearDays) break;
      days -= yearDays;
    }
    if (yy > 2050) return null;
    var lm2 = lunarLeapMonth(yy);
    for (mm = 1; mm <= 12; mm++) {
      var md = lunarMonthDays(yy, mm, false);
      if (days < md) return { y: yy, m: mm, d: days + 1, leap: false };
      days -= md;
      if (lm2 === mm) {
        var ld = lunarMonthDays(yy, mm, true);
        if (days < ld) return { y: yy, m: mm, d: days + 1, leap: true };
        days -= ld;
      }
    }
    return null;
  }

  /* ─────────── 사주 4주 계산 ─────────── */
  function computePillars(solarY, solarM, solarD, hour) {
    var hasHour = hour !== null && hour !== undefined && hour !== "";
    var h = hasHour ? Number(hour) : null;
    if (hasHour && (isNaN(h) || h < 0 || h > 23)) { hasHour = false; h = null; }
    h = hasHour ? Math.floor(h) : null;

    var jdn = gregToJDN(solarY, solarM, solarD);
    var birthJD = jdn - 0.5 + (h === null ? 12 : h) / 24; // KST 벽시계 JD (모름=정오 기준)

    /* 절입 경계 찾기: solarYear-1 ~ solarYear+1 */
    var before = null, after = null;
    for (var sy = solarY - 1; sy <= solarY + 1; sy++) {
      for (var k = 0; k < 12; k++) {
        var tjd = solarTermJD(sy, k);
        if (tjd <= birthJD) {
          if (!before || tjd > before.jd) before = { jd: tjd, monthOrder: k, year: sy };
        } else if (!after || tjd < after.jd) {
          after = { jd: tjd, monthOrder: k, year: sy };
        }
      }
    }
    var boundary = false;
    if (h === null) {
      var termDayJDN = Math.floor(before.jd + 0.5 + 1e-9); // KST 날짜의 JDN
      var nextDayJDN = Math.floor(after.jd + 0.5 + 1e-9);
      if (termDayJDN === jdn || nextDayJDN === jdn) boundary = true;
    }

    /* 년주 */
    var yearIdx = mod(before.year - 4, 60);
    var yearP = pillarFromIndex(yearIdx);

    /* 월주 */
    var mOrder = before.monthOrder; // 0=寅 … 11=丑
    var mStem = (yearP.stem % 5 * 2 + 2 + mOrder) % 10;
    var mBranch = (2 + mOrder) % 12;
    var monthP = pillarFromIndex(indexFromStemBranch(mStem, mBranch));

    /* 일주 */
    var dayJDN = jdn + (h !== null && h >= 23 ? 1 : 0);
    var dayP = pillarFromIndex(dayIndexFromJDN(dayJDN));

    /* 시주 */
    var hourP = null;
    if (h !== null) {
      var hBranch = Math.floor(((h + 1) % 24) / 2);
      var hStem = (dayP.stem % 5 * 2 + hBranch) % 10;
      hourP = pillarFromIndex(indexFromStemBranch(hStem, hBranch));
    }

    return {
      year: yearP,
      month: monthP,
      day: dayP,
      hour: hourP,
      solar: { y: solarY, m: solarM, d: solarD },
      hourValue: h,
      boundary: boundary,
      termBefore: { ko: TERMS[before.monthOrder].ko, at: jdToDateTime(before.jd) }
    };
  }

  function parseDateStr(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || "").trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var back = jdnToGreg(gregToJDN(y, mo, d));
    if (back.y !== y || back.m !== mo || back.d !== d) return null;
    return { y: y, m: mo, d: d };
  }

  /* 사람 1명의 입력 → 사주 */
  function computePerson(input) {
    input = input || {};
    var cal = input.cal === "lunar" ? "lunar" : "solar";
    var dt = parseDateStr(input.birth);
    if (!dt) return { ok: false, error: "cp.msg.need" };
    var solar = dt, lunar = null, converted = false;
    if (cal === "lunar") {
      var iso = lunarToSolar(dt.y, dt.m, dt.d, !!input.leap);
      if (!iso) return { ok: false, error: "cp.msg.lunar" };
      solar = iso;
      converted = true;
      lunar = { y: dt.y, m: dt.m, d: dt.d, leap: !!input.leap };
    } else {
      lunar = solarToLunar(solar.y, solar.m, solar.d);
    }
    if (solar.y < 1900 || solar.y > 2050) return { ok: false, error: "cp.msg.bad" };

    var hour = null;
    if (input.hour !== null && input.hour !== undefined && input.hour !== "") {
      var hn = Number(input.hour);
      if (!isNaN(hn) && hn >= 0 && hn <= 23) hour = Math.floor(hn);
    }

    var pil = computePillars(solar.y, solar.m, solar.d, hour);
    var oh = [0, 0, 0, 0, 0];
    addPillarOH(pil.year, oh);
    addPillarOH(pil.month, oh);
    addPillarOH(pil.day, oh);
    if (pil.hour) addPillarOH(pil.hour, oh);

    return {
      ok: true,
      person: {
        name: String(input.name || "").trim().slice(0, 20),
        gender: String(input.gender || "").slice(0, 4),
        cal: cal,
        leap: !!input.leap,
        solar: pil.solar,
        lunar: lunar,
        converted: converted,
        hour: hour,
        pillars: pil,
        year: pil.year,
        month: pil.month,
        day: pil.day,
        hourPillar: pil.hour,
        boundary: pil.boundary,
        ilgan: pil.day.stem,
        ilganOH: STEM_OH[pil.day.stem],
        zodiac: ANIMALS_KO[pil.year.branch],
        elements: oh,
        hasHour: pil.hour !== null
      }
    };
  }
  function addPillarOH(p, oh) {
    oh[STEM_OH[p.stem]] += 1;
    oh[BRANCH_OH[p.branch]] += 1;
  }

  /* ─────────── 관계 판정 ─────────── */
  var PAIRS = {
    yuk: [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]],
    chung: [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]],
    hae: [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]],
    pa: [[0, 9], [3, 6], [1, 4], [7, 10]],
    hyung: [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3]]
  };
  var SAM_GROUPS = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
  var SELF_HYUNG = [4, 6, 9, 11];

  function hasPair(list, a, b) {
    for (var i = 0; i < list.length; i++) {
      if ((list[i][0] === a && list[i][1] === b) || (list[i][0] === b && list[i][1] === a)) return true;
    }
    return false;
  }
  function branchRels(a, b) {
    var rels = [];
    if (hasPair(PAIRS.yuk, a, b)) rels.push("yuk");
    if (a !== b) {
      for (var i = 0; i < SAM_GROUPS.length; i++) {
        if (SAM_GROUPS[i].indexOf(a) >= 0 && SAM_GROUPS[i].indexOf(b) >= 0) rels.push("sam");
      }
    }
    if (hasPair(PAIRS.chung, a, b)) rels.push("chung");
    if (hasPair(PAIRS.hyung, a, b)) rels.push("hyung");
    if (a === b && SELF_HYUNG.indexOf(a) >= 0) rels.push("hyung");
    if (hasPair(PAIRS.hae, a, b)) rels.push("hae");
    if (hasPair(PAIRS.pa, a, b)) rels.push("pa");
    if (a === b) rels.push("same");
    return rels;
  }
  function pickBranchRel(a, b) {
    var r = branchRels(a, b);
    var order = ["yuk", "sam", "chung", "hyung", "same", "hae", "pa"];
    for (var i = 0; i < order.length; i++) if (r.indexOf(order[i]) >= 0) return order[i];
    return "";
  }
  function stemRel(a, b) {
    if (Math.abs(a - b) === 5) return "hap";
    if (Math.abs(a - b) === 6) return "chung";
    if (a === b) return "same";
    return "";
  }
  function ohRel(ea, eb) {
    if (ea === eb) return "bi";
    if ((ea + 1) % 5 === eb) return "sang";   // a가 b를 生
    if ((eb + 1) % 5 === ea) return "sangR";  // b가 a를 生
    return "geuk";                            // 상극 (a가 b를 剋 또는 반대)
  }

  /* ─────────── 궁합 점수 (재미용 산정식) ─────────── */
  function analyze(pa, pb) {
    if (!pa || !pb) return null;
    var items = [];
    var total = 58;
    function add(key, delta, kind) {
      if (!delta) { items.push({ key: key, delta: 0, kind: "mid" }); return; }
      items.push({ key: key, delta: delta, kind: kind });
      total += delta;
    }

    /* ① 일간 천간 */
    var sr = stemRel(pa.day.stem, pb.day.stem);
    if (sr === "hap") add("cp.rel.stem.hap", 10, "good");
    else if (sr === "chung") add("cp.rel.stem.chung", -7, "bad");
    else if (sr === "same") add("cp.rel.stem.same", 2, "mid");

    /* ② 일지 지지 */
    var br = pickBranchRel(pa.day.branch, pb.day.branch);
    if (br === "yuk") add("cp.rel.branch.yuk", 12, "good");
    else if (br === "sam") add("cp.rel.branch.sam", 8, "good");
    else if (br === "chung") add("cp.rel.branch.chung", -10, "bad");
    else if (br === "hyung") add("cp.rel.branch.hyung", -5, "bad");
    else if (br === "same") add("cp.rel.branch.same", 2, "mid");
    else if (br === "hae") add("cp.rel.branch.hae", -3, "bad");
    else if (br === "pa") add("cp.rel.branch.pa", -2, "bad");

    /* ③ 년지(띠) */
    var yr = pickBranchRel(pa.year.branch, pb.year.branch);
    if (yr === "yuk") add("cp.rel.year.yuk", 4, "good");
    else if (yr === "sam") add("cp.rel.year.sam", 3, "good");
    else if (yr === "chung") add("cp.rel.year.chung", -4, "bad");
    else if (yr === "hyung") add("cp.rel.year.hyung", -2, "bad");
    else if (yr === "same") add("cp.rel.year.same", 1, "mid");
    else if (yr === "hae") add("cp.rel.year.hae", -1, "bad");

    /* ④ 일간 오행 상생·상극 */
    var or = ohRel(pa.ilganOH, pb.ilganOH);
    if (or === "bi") add("cp.rel.oh.bi", 3, "mid");
    else if (or === "sang" || or === "sangR") add("cp.rel.oh.sang", 6, "good");
    else add("cp.rel.oh.geuk", -4, "bad");

    /* ⑤ 오행 균형 (두 사람 합산) */
    var counts = [0, 0, 0, 0, 0], i;
    for (i = 0; i < 5; i++) counts[i] = (pa.elements[i] || 0) + (pb.elements[i] || 0);
    var present = 0, missing = [];
    for (i = 0; i < 5; i++) {
      if (counts[i] > 0) present += 1; else missing.push(i);
    }
    var balanceDelta = present >= 5 ? 5 : (present - 3) * 2;
    add("cp.rel.balance", balanceDelta, balanceDelta >= 0 ? "good" : "bad");

    total = Math.max(35, Math.min(98, Math.round(total)));

    var tier = total >= 90 ? 5 : total >= 80 ? 4 : total >= 70 ? 3 : total >= 60 ? 2 : 1;

    /* 핵심 키워드 (최대 3개) */
    var kws = [];
    function kw(k) { if (kws.indexOf(k) < 0 && kws.length < 3) kws.push(k); }
    if (sr === "hap" || br === "yuk" || yr === "yuk") kw("harmony");
    if (br === "yuk" || br === "sam") kw("spark");
    if (br === "sam") kw("teamwork");
    if (or === "sang" || or === "sangR") kw("support");
    if (sr === "same" || br === "same") kw("twin");
    if (sr === "chung" || br === "chung" || yr === "chung") kw("honesty");
    if (br === "hyung" || br === "hae" || br === "pa" || yr === "hyung" || yr === "hae") kw("patience");
    if (or === "geuk") kw("respect");
    if (tier >= 4) kw("long");
    if (tier <= 2) kw("talk");
    if (!kws.length) kw("growth");

    /* 부족한 오행 → 행운 요소 */
    var luckyEl;
    if (missing.length) luckyEl = missing[0];
    else luckyEl = (pa.ilganOH + 4) % 5; // 일간을 生하는 오행

    return {
      a: pa,
      b: pb,
      score: total,
      tier: tier,
      items: items,
      keywords: kws,
      counters: { stem: sr, dayBranch: br, yearBranch: yr, oh: or },
      ohCounts: counts,
      missing: missing,
      luckyEl: luckyEl
    };
  }

  /* ─────────── 유료 전체 리포트 (한국어 상세 풀이) ─────────── */
  var OH_NAME = ["목(木)", "화(火)", "토(土)", "금(金)", "수(水)"];
  var OH_PERSONALITY = [
    "새로운 것을 시작하는 힘과 뻗어 나가려는 기운이 큽니다. 어려움 속에서도 방법을 찾아내고, 주변 사람에게는 든든한 나무 그늘 같은 존재입니다. 다만 계획이 틀어지면 마음이 급해질 수 있습니다.",
    "표현이 밝고 열정적인 기운입니다. 마음이 따뜻하고 사람을 끌어당기는 에너지가 있으며, 즐거운 일 앞에서는 누구보다 빠르게 달려갑니다. 기분이 얼굴에 그대로 나타나니 감정을 가라앉히는 한 박자가 평안의 열쇠입니다.",
    "신뢰와 안정을 소중히 여기는 기운입니다. 약속을 지키고 상대를 묵묵히 챙기며, 어느 자리에서든 중심을 잡아 줍니다. 변화보다 익숙함이 편하지만, 한 번 마음을 열면 오래 곁을 지키는 사람입니다.",
    "원칙과 결단이 분명한 기운입니다. 옳고 그름을 솔직하게 말하고, 맡은 일은 끝까지 정리해 내는 힘이 있습니다. 감정 표현이 절제되어 무뚝뚝해 보일 수 있지만, 속은 누구보다 정직하고 의리 있습니다.",
    "지혜와 유연함을 지닌 기운입니다. 상대의 마음을 잘 읽고, 흐르는 물처럼 상황에 맞게 적응합니다. 생각이 많아 결정을 미루거나 속 이야기를 잘 꺼내지 않을 수 있어, 가끔은 먼저 말로 표현해 주면 좋습니다."
  ];
  var BRANCH_TRAIT = [
    "자(子) — 밤의 지혜. 생각이 깊고 시작하는 힘이 있습니다.",
    "축(丑) — 새벽의 성실. 묵묵한 인내와 신뢰가 강점입니다.",
    "인(寅) — 봄의 기상. 추진력과 용기가 있습니다.",
    "묘(卯) — 봄꽃의 다정함. 배려와 친화력이 뛰어납니다.",
    "진(辰) — 대지의 포용. 큰 그림을 보고 다재다능합니다.",
    "사(巳) — 초여름의 열정. 집중력과 끈기가 있습니다.",
    "오(午) — 한낮의 활력. 표현력과 사교성이 좋습니다.",
    "미(未) — 늦여름의 부드러움. 섬세하고 예술적 감각이 있습니다.",
    "신(申) — 가을의 결단. 재치와 행동력이 있습니다.",
    "유(酉) — 수확의 정갈함. 세심함과 완성도가 높습니다.",
    "술(戌) — 가을의 충직함. 책임감과 의리가 강합니다.",
    "해(亥) — 겨울의 포용. 너그럽고 잠재력이 큽니다."
  ];
  var BRANCH_TALK = {
    yuk: "일지가 육합으로 맺어져 있어 함께 있으면 말이 자연스럽게 이어집니다. 상대의 농담과 표정을 잘 읽는 사이입니다.",
    sam: "일지가 삼합의 한 짝이라 같은 목표를 향해 힘을 합칠 때 특히 좋습니다. 함께 계획을 세워 보세요.",
    chung: "일지가 서로 마주 보는 충(沖)이라 생각의 속도와 생활 리듬이 다를 수 있습니다. 한 사람이 말할 때 끝까지 듣고, 질문으로 확인하는 대화법이 큰 도움이 됩니다.",
    hyung: "일지에 형(刑)이 있어 가까워질수록 예의를 잃기 쉽습니다. 고마움과 미안함을 말로 표현하는 습관이 중요합니다.",
    hae: "일지에 해(害)가 있어 작은 오해가 쌓일 수 있습니다. 중요한 이야기는 문자로 한 번 더 남겨 두면 좋습니다.",
    pa: "일지에 파(破)가 있어 약속이 어긋나기 쉬우니, 만남의 시간·장소는 미리 명확히 정해 두세요.",
    same: "일지가 같아 취향과 생활 리듬이 닮았습니다. 서로의 좋아하는 것을 함께 나누면 대화가 풍성해집니다.",
    "": "일지 사이에 특별한 합이나 충은 없어, 대화를 쌓아 가는 만큼 가까워지는 편안한 관계입니다."
  };
  var BRANCH_CONFLICT = {
    chung: "일지 충 — 의견이 정면으로 갈리면 그 자리에서 결론을 내리지 말고, 하루 뒤 다시 이야기해 보세요. 결정은 '둘 다 조금씩 양보'가 잘 맞는 관계입니다.",
    hyung: "일지 형 — 서로 기대는 마음이 커질수록 서운함도 커집니다. 각자 혼자만의 시간을 존중해 주세요.",
    hae: "일지 해 — 말의 의도는 좋은데 전달이 다르게 되기 쉽습니다. '난 이렇게 느꼈어'라고 감정을 이름 붙여 말해 보세요.",
    pa: "일지 파 — 약속 시간·장소·역할을 미리 정해 두면 오해가 줄어듭니다.",
    "": ""
  };
  var OH_LUCK = [
    { color: "초록·연두", food: "나물·채소·녹차", date: "공원 산책, 식물원, 북카페" },
    { color: "빨강·주황·분홍", food: "매콤한 음식·구이·홍차(대추차)", date: "노을 산책, 공연·영화, 저녁 야시장" },
    { color: "노랑·베이지·갈색", food: "누룽지·현미밥·고구마·단호박", date: "전통시장, 한옥 카페, 흙길 트레킹" },
    { color: "흰색·금색·은색", food: "쌀밥·두부·배·버섯", date: "서점, 박물관·미술관, 정갈한 한정식" },
    { color: "파랑·검정·남색", food: "국·탕·생선·차(녹차·커피)", date: "강변·호수 산책, 찻집, 비 오는 날 영화" }
  ];
  var GREETINGS = [
    { code: "ko", flag: "🇰🇷", name: "한국어", text: "안녕하세요" },
    { code: "en", flag: "🇺🇸", name: "English", text: "Hello" },
    { code: "vi", flag: "🇻🇳", name: "Tiếng Việt", text: "Xin chào" },
    { code: "zh", flag: "🇨🇳", name: "中文", text: "你好" },
    { code: "ja", flag: "🇯🇵", name: "日本語", text: "こんにちは" },
    { code: "th", flag: "🇹🇭", name: "ภาษาไทย", text: "สวัสดี" }
  ];

  function nameOf(p, fallback) {
    return (p && p.name) ? p.name : fallback;
  }

  function buildReport(an) {
    var A = an.a, B = an.b;
    var na = nameOf(A, "첫 번째 사람"), nb = nameOf(B, "두 번째 사람");
    var eA = A.ilganOH, eB = B.ilganOH, or = an.counters.oh;
    var ohLine;
    if (or === "sang") ohLine = na + "의 " + OH_NAME[eA] + "가 " + nb + "의 " + OH_NAME[eB] + "를 生하는 상생 관계입니다. 서로에게 기운을 보태 주는 사이로, 힘든 날일수록 서로가 가장 좋은 응원이 될 수 있습니다.";
    else if (or === "sangR") ohLine = nb + "의 " + OH_NAME[eB] + "가 " + na + "의 " + OH_NAME[eA] + "를 生하는 상생 관계입니다. 한쪽이 지칠 때 다른 쪽이 힘을 불어넣어 주는 균형 잡힌 사이입니다.";
    else if (or === "bi") ohLine = "두 분의 일간 오행이 같은 " + OH_NAME[eA] + "입니다. 공감대가 크고 취향도 닮아 함께 있으면 편안하지만, 같은 약점이 같은 순간에 드러나기도 하니 서로가 서로의 거울이 되어 줄 수 있습니다.";
    else ohLine = "두 분의 일간 오행은 " + OH_NAME[eA] + "와 " + OH_NAME[eB] + "로 상극(相剋)의 관계입니다. 서로 다른 방식으로 세상을 보기 때문에 함께 배우는 것이 많고, 각자의 경계를 존중하면 오히려 강한 자극제가 됩니다.";

    /* 1. 성격 & 감정 읽기 */
    var sec1 = [
      "【" + na + "】 일간 " + A.day.hanja + "(" + A.day.ganji + ") · " + OH_NAME[eA] + " — " + OH_PERSONALITY[eA] + " 일지 " + BRANCH_TRAIT[A.day.branch],
      "【" + nb + "】 일간 " + B.day.hanja + "(" + B.day.ganji + ") · " + OH_NAME[eB] + " — " + OH_PERSONALITY[eB] + " 일지 " + BRANCH_TRAIT[B.day.branch],
      ohLine,
      "년주(띠)로 보면 " + na + "은 " + A.year.ganji + "(" + A.year.animal + "띠), " + nb + "은 " + B.year.ganji + "(" + B.year.animal + "띠)입니다. 어릴 때부터 몸에 밴 기질이 이 두 띠의 색깔을 닮아 있어요."
    ];

    /* 2. 대화 스타일 & 문화 교류 팁 */
    var talk = [BRANCH_TALK[an.counters.dayBranch] || BRANCH_TALK[""]];
    if (an.counters.stem === "hap") talk.push("일간이 천간 합으로 맺어져 처음부터 말이 잘 통하는 편입니다. 상대가 말을 꺼내기 전에 의도를 알아채는 날도 많습니다.");
    else if (an.counters.stem === "chung") talk.push("일간에 천간 충이 있어 말의 순서가 다를 수 있습니다. 한 사람은 결론부터, 다른 사람은 과정부터 이야기하니 상대의 말이 끝날 때까지 기다려 주면 오해가 줄어듭니다.");
    else if (an.counters.stem === "same") talk.push("일간이 같아 생각의 결이 닮았습니다. 말하지 않아도 통하는 부분이 있지만, 같은 고집이 부딪치면 양보가 어려울 수 있습니다.");
    var sec2 = talk.concat([
      "문화 교류 팁 — 서로의 나라 인사말로 대화를 시작해 보세요. " + GREETINGS.map(function (g) { return g.flag + " " + g.text + "(" + g.name + ")"; }).join(", ") + ".",
      "좋아하는 음식·명절·주말을 보내는 방법을 하나씩 주고받으면 문화 차이가 오해 없이 대화 거리가 됩니다. 중요한 약속과 일정은 문자로 한 번 더 확인해 주세요.",
      "이 사이트의 화상대화실(video.html)은 운영자가 입회하는 1:1 방에서 천천히 이야기할 수 있고, 실시간 통역 도우미도 함께 쓸 수 있습니다."
    ]);

    /* 3. 갈등 포인트 & 다정한 해결법 */
    var sec3 = [];
    var c = an.counters;
    if (c.dayBranch && BRANCH_CONFLICT[c.dayBranch]) sec3.push(BRANCH_CONFLICT[c.dayBranch]);
    if (an.counters.stem === "chung") sec3.push("천간 충 — 말투가 날카로워지는 순간이 옵니다. '사실(무슨 일) → 느낌(내 마음) → 부탁(원하는 것)' 순서로 말해 보세요.");
    if (c.yearBranch === "chung") sec3.push("띠가 서로 충이라 살아온 환경과 세대 감각이 다를 수 있습니다. 상대의 경험을 '그럴 수 있겠다'고 먼저 받아 주세요.");
    if (or === "geuk") sec3.push("오행 상극 — 서로를 고치려 들기보다 '이 친구는 이렇게 하는 사람'이라고 인정해 주는 것이 가장 좋은 해결법입니다.");
    if (!sec3.length) sec3.push("크게 부딪힐 요소는 적은 편입니다. 다만 익숙해진 뒤 말을 줄이지 않도록, 하루 한 번은 오늘 있었던 일을 나눠 보세요.");
    sec3.push("다툰 날에는 하루 안에 먼저 안부를 건네 보세요. 궁합에서는 누가 먼저 사과하는지보다 다시 대화를 시작하는 용기가 더 중요합니다.");

    /* 4. 행운 컬러·음식·데이트 팁 */
    var le = an.luckyEl, lk = OH_LUCK[le];
    var missingNames = an.missing.map(function (i) { return OH_NAME[i]; });
    var sec4 = [
      "두 분에게 함께 더해 주면 좋은 오행은 " + OH_NAME[le] + "입니다." + (missingNames.length ? " (두 분 사주를 합쳐 볼 때 " + missingNames.join("·") + " 기운이 비어 있어요.)" : " (오행이 고루 갖춰져 있어 일간을 生하는 기운을 골랐어요.)"),
      "행운의 컬러 — " + lk.color,
      "행운의 음식 — " + lk.food + " (당뚝마을 누룽지·전통차는 土 기운으로도 잘 어울립니다)",
      "나들이·데이트 팁 — " + lk.date,
      "행운의 숫자(재미로) — " + ((an.score + A.day.index + B.day.index) % 9 + 1) + " · 행운의 방향 대신 '함께 가고 싶은 곳'을 한 곳 지정해 보세요."
    ];

    return {
      sections: [
        { key: "cp.paid.1t", paras: sec1 },
        { key: "cp.paid.2t", paras: sec2 },
        { key: "cp.paid.3t", paras: sec3 },
        { key: "cp.paid.4t", paras: sec4 }
      ],
      greetings: GREETINGS,
      shareCard: {
        aLine: na + " · 년주 " + A.year.ganji + "(" + A.year.animal + "띠) · 일주 " + A.day.ganji,
        bLine: nb + " · 년주 " + B.year.ganji + "(" + B.year.animal + "띠) · 일주 " + B.day.ganji,
        score: an.score
      }
    };
  }

  var ENGINE = {
    STEMS_KO: STEMS_KO, STEMS_HANJA: STEMS_HANJA,
    BRANCHES_KO: BRANCHES_KO, BRANCHES_HANJA: BRANCHES_HANJA,
    ANIMALS_KO: ANIMALS_KO, STEM_OH: STEM_OH, BRANCH_OH: BRANCH_OH, OH_KEYS: OH_KEYS,
    OH_NAME: OH_NAME, GREETINGS: GREETINGS, OH_LUCK: OH_LUCK,
    TERMS: TERMS,
    mod: mod, pad2: pad2,
    gregToJDN: gregToJDN, jdnToGreg: jdnToGreg, jdToDateTime: jdToDateTime,
    sunLongitude: sunLongitude, solarTermJD: solarTermJD,
    pillarFromIndex: pillarFromIndex, dayIndexFromJDN: dayIndexFromJDN, dayPillar: dayPillar,
    lunarToJDN: lunarToJDN, lunarToSolar: lunarToSolar, solarToLunar: solarToLunar,
    lunarLeapMonth: lunarLeapMonth, lunarMonthDays: lunarMonthDays,
    parseDateStr: parseDateStr, computePillars: computePillars, computePerson: computePerson,
    branchRels: branchRels, pickBranchRel: pickBranchRel, stemRel: stemRel, ohRel: ohRel,
    analyze: analyze, buildReport: buildReport,
    greetLine: function (g) { return g.flag + " " + g.text + " (" + g.name + ")"; }
  };

  root.GCC_COMPAT_ENGINE = ENGINE;
  if (typeof module !== "undefined" && module.exports) module.exports = ENGINE;
})(typeof window !== "undefined" ? window : globalThis);
