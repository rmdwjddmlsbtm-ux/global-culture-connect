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

  /* ─────────── 십신 · 일간 세력 · 직업 적성 (🧭 나 × 직업 모드) ─────────── */
  var TG_GROUPS = ["bi", "sik", "jae", "gwan", "in"];
  /* 지지 본기(本氣) 천간: 子癸 丑己 寅甲 卯乙 辰戊 巳丙 午丁 未己 申庚 酉辛 戌戊 亥壬 */
  var BRANCH_MAIN_STEM = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];
  var TG_MAP = {
    bigyeon: "bi", geopjae: "bi", siksin: "sik", sanggwan: "sik",
    pyeonjae: "jae", jeongjae: "jae", pyeongwan: "gwan", jeonggwan: "gwan",
    pyeonin: "in", jeongin: "in"
  };

  /* 일간(dayStem) 기준으로 다른 천간(stem)의 십신 구하기 */
  function tenGod(dayStem, stem) {
    var de = STEM_OH[dayStem], te = STEM_OH[stem];
    var same = (dayStem % 2) === (stem % 2);
    if (de === te) return same ? "bigyeon" : "geopjae";              // 비견 · 겁재
    if ((de + 1) % 5 === te) return same ? "siksin" : "sanggwan";    // 식신 · 상관 (我生)
    if ((de + 2) % 5 === te) return same ? "pyeonjae" : "jeongjae";  // 편재 · 정재 (我克)
    if ((te + 2) % 5 === de) return same ? "pyeongwan" : "jeonggwan"; // 편관 · 정관 (克我)
    return same ? "pyeonin" : "jeongin";                              // 편인 · 정인 (生我)
  }

  /* 사주 한 사람의 십신 분포 · 일간 세력(신강/중화/신약) · 보완 오행 */
  function careerProfile(p) {
    var d = p.day.stem;
    var tgCount = { bi: 0, sik: 0, jae: 0, gwan: 0, in: 0 };
    function addTG(s) { tgCount[TG_MAP[tenGod(d, s)]] += 1; }
    addTG(p.year.stem); addTG(p.month.stem); addTG(p.day.stem);
    if (p.hourPillar) addTG(p.hourPillar.stem);
    addTG(BRANCH_MAIN_STEM[p.year.branch]);
    addTG(BRANCH_MAIN_STEM[p.month.branch]);
    addTG(BRANCH_MAIN_STEM[p.day.branch]);
    if (p.hourPillar) addTG(BRANCH_MAIN_STEM[p.hourPillar.branch]);
    var tgTotal = 0;
    TG_GROUPS.forEach(function (g) { tgTotal += tgCount[g]; });
    var tgPct = {};
    TG_GROUPS.forEach(function (g) { tgPct[g] = tgTotal ? Math.round(tgCount[g] / tgTotal * 100) : 0; });

    var els = p.elements, dayOH = p.ilganOH, genOH = (dayOH + 4) % 5, i;
    var totalEl = 0;
    for (i = 0; i < 5; i++) totalEl += els[i] || 0;
    var support = (els[dayOH] || 0) + (els[genOH] || 0); // 비겁 + 인성
    var ratio = totalEl ? support / totalEl : 0.5;
    var strength = ratio >= 0.5 ? "strong" : (ratio >= 0.36 ? "mid" : "weak");
    /* 보완 오행(재미용 용신): 신강 → 식상·재성·관성 / 신약 → 인성·비겁 */
    var favor = strength === "strong"
      ? [(dayOH + 1) % 5, (dayOH + 2) % 5, (dayOH + 3) % 5]
      : (strength === "mid" ? [(dayOH + 1) % 5, (dayOH + 2) % 5, genOH] : [genOH, dayOH]);

    var maxI = 0, minI = 0;
    for (i = 1; i < 5; i++) {
      if ((els[i] || 0) > (els[maxI] || 0)) maxI = i;
      if ((els[i] || 0) < (els[minI] || 0)) minI = i;
    }
    var lacking = [];
    for (i = 0; i < 5; i++) if (!els[i]) lacking.push(i);
    var excess = (els[maxI] || 0) >= 3 ? maxI : null;
    var tgTop = TG_GROUPS.slice().sort(function (a, b) { return tgCount[b] - tgCount[a]; });

    return {
      tgCount: tgCount, tgPct: tgPct, tgTop: tgTop, tgTotal: tgTotal,
      strength: strength, strengthPct: Math.round(ratio * 100), ratio: ratio,
      favor: favor, lacking: lacking, excess: excess,
      dayOH: dayOH, genOH: genOH
    };
  }

  /* 직업군 12종 — 오행(els)과 십신(tg) 적성을 함께 본다 */
  var JOBS = [
    { key: "edu", emoji: "🎓", els: [0, 1], tg: ["in", "sik"], ko: "교육·강의·자격 과정", tag: "가르치고 기르는 일 — 자격 과정·평생교육·코칭·멘토링" },
    { key: "food", emoji: "🍚", els: [2, 0], tg: ["sik", "jae"], ko: "식품·조리·농업·전통주", tag: "재료를 다루고 손맛으로 승부하는 일 — 외식·식품제조·농림·발효" },
    { key: "media", emoji: "🎬", els: [1], tg: ["sik"], ko: "문화·예술·콘텐츠·언론", tag: "표현하고 알리는 일 — 미디어·영상·글쓰기·공연·디자인" },
    { key: "tech", emoji: "⚙️", els: [3, 4], tg: ["sik", "gwan"], ko: "기술·IT·제조·공학", tag: "원리를 파고들어 만들어 내는 일 — IT·기계·전기·연구개발" },
    { key: "biz", emoji: "💼", els: [2, 3], tg: ["jae"], ko: "사업·유통·영업·무역", tag: "사람과 물건을 잇는 일 — 판매·유통·수입·자영업" },
    { key: "finance", emoji: "🏦", els: [3, 2], tg: ["jae", "gwan"], ko: "금융·회계·부동산", tag: "숫자와 계약을 다루는 일 — 세무·회계·보험·부동산" },
    { key: "public", emoji: "🏛️", els: [3, 2], tg: ["gwan"], ko: "공공·행정·조직 관리", tag: "규칙과 질서로 조직을 움직이는 일 — 공무·행정·총무·관리" },
    { key: "care", emoji: "🏥", els: [2, 4], tg: ["in"], ko: "의료·건강·복지·상담", tag: "사람을 돌보고 회복시키는 일 — 보건·요양·복지·상담·치유" },
    { key: "travel", emoji: "✈️", els: [4, 1], tg: ["jae", "sik"], ko: "여행·관광·서비스·외국어", tag: "낯선 곳과 사람을 잇는 일 — 관광·통역·숙박·항공·서비스" },
    { key: "sport", emoji: "🏌️", els: [0, 1], tg: ["bi"], ko: "운동·스포츠·레저 지도", tag: "몸으로 익힌 것을 가르치는 일 — 스포츠지도·레저·건강운동" },
    { key: "research", emoji: "🔬", els: [4, 3], tg: ["in", "gwan"], ko: "연구·법률·분석·자문", tag: "파고들어 답을 내는 일 — 연구·법무·감정·컨설팅" },
    { key: "craft", emoji: "🔨", els: [3, 2], tg: ["sik"], ko: "기능·제작·시공·디자인", tag: "손으로 완성하는 일 — 제조·건설·설비·공예·디자인" }
  ];

  /* 직업군 하나의 매칭 점수(%) — 일간 오행 · 보완 오행 · 십신 비중 · 신강/신약 */
  function careerScore(p, pc, job) {
    var dayOH = p.ilganOH, fav = pc.favor;
    var sc = 46;
    if (job.els.indexOf(dayOH) >= 0) sc += 7;
    if (job.els.indexOf(fav[0]) >= 0) sc += 12;
    else if (job.els.indexOf(fav[1]) >= 0 || (fav[2] !== undefined && job.els.indexOf(fav[2]) >= 0)) sc += 6;
    if (pc.excess !== null && job.els.indexOf(pc.excess) >= 0) sc -= 5;
    if (pc.lacking.length && job.els.some(function (e) { return pc.lacking.indexOf(e) >= 0; })) sc += 5;
    var share = 0;
    job.tg.forEach(function (g) { share += (pc.tgPct[g] || 0); });
    sc += Math.round(share / 100 * 34);
    if (pc.strength === "strong" && (job.tg.indexOf("sik") >= 0 || job.tg.indexOf("jae") >= 0 || job.tg.indexOf("gwan") >= 0)) sc += 4;
    if (pc.strength === "weak" && (job.tg.indexOf("in") >= 0 || job.tg.indexOf("bi") >= 0)) sc += 4;
    if (pc.strength === "mid") sc += 3;
    return Math.max(38, Math.min(97, Math.round(sc)));
  }

  /* 🧭 나 × 직업 · 적성 궁합 (1인 단독 분석) */
  function analyzeCareer(p) {
    if (!p) return null;
    var pc = careerProfile(p);
    var all = JOBS.map(function (job) {
      return { key: job.key, emoji: job.emoji, ko: job.ko, tag: job.tag, score: careerScore(p, pc, job), els: job.els.slice(), tg: job.tg.slice() };
    });
    all.sort(function (a, b) { return b.score - a.score; });
    var top = all.slice(0, 5);
    var score = top[0].score;
    var tier = score >= 90 ? 5 : score >= 80 ? 4 : score >= 70 ? 3 : score >= 60 ? 2 : 1;

    var kws = [];
    function kw(k) { if (kws.indexOf(k) < 0 && kws.length < 3) kws.push(k); }
    var topTG = pc.tgTop[0];
    if (topTG === "in") kw("expertise");
    else if (topTG === "sik") kw("creativity");
    else if (topTG === "jae") kw("money");
    else if (topTG === "gwan") kw("stability");
    else kw("independence");
    if (pc.strength === "strong") kw("leadership");
    else if (pc.strength === "weak") { kw("people"); kw("teamwork"); }
    kw(["growth", "passion", "stability", "precision", "planning"][pc.dayOH]);
    if (pc.lacking.length) kw("balance");
    if (score >= 88) kw("expertise");
    if (!kws.length) kw("growth");

    var an = {
      career: true, mode: "career", a: p, b: null,
      score: score, tier: tier, keywords: kws, items: [],
      top: top, jobs: all, profile: pc,
      ohCounts: p.elements.slice(), missing: pc.lacking.slice(), luckyEl: pc.favor[0],
      counters: { strength: pc.strength, tgTop: pc.tgTop, dayOH: pc.dayOH, favor: pc.favor.slice() }
    };
    an.insight = buildInsight(an);
    return an;
  }

  /* ─────────── 궁합 종류 6종 · 종류별 가중치 ─────────── */
  var MODES = ["couple", "business", "work", "family", "friend", "career"];
  var MODE_WEIGHTS = {
    couple:   { stem: 1.0, day: 1.0, year: 1.0, oh: 1.0, balance: 1.0 },
    business: { stem: 1.1, day: 0.9, year: 0.4, oh: 0.9, balance: 1.0 },
    work:     { stem: 1.0, day: 0.7, year: 0.5, oh: 1.0, balance: 0.8 },
    family:   { stem: 1.0, day: 0.8, year: 1.2, oh: 1.1, balance: 1.0 },
    friend:   { stem: 0.9, day: 0.6, year: 1.1, oh: 0.9, balance: 1.2 }
  };

  /* 역할 성향 · 짧은 이름(oh 0木 1火 2土 3金 4水) */
  var ROLE_SHORT = ["성장 추진형", "영업·소통형", "관리·중재형", "원칙·정리형", "기획·전략형"];
  var ROLE_STYLE = [
    "성장 추진형 — 새 판을 벌리고 사람을 키우는 역할",
    "영업·소통형 — 사람을 움직이고 분위기를 만드는 역할",
    "관리·중재형 — 안정적으로 챙기고 중심을 잡는 역할",
    "원칙·정리형 — 규칙과 숫자로 마무리하는 역할",
    "기획·전략형 — 흐름을 읽고 판을 설계하는 역할"
  ];
  var STRENGTH_TXT = {
    strong: "일간 세력이 강한 신강(身强)이라 주도권을 쥐고 밀어붙이는 자리에서 강합니다",
    mid: "일간 세력이 중화(中和)되어 균형 잡힌 판단을 합니다",
    weak: "일간 세력이 약한 신약(身弱)이라 든든한 시스템·동료가 있을 때 실력을 발휘합니다"
  };
  var WORK_STYLE_BY_OH = [
    "새 판을 벌이는 일, 기획 초안을 만드는 일에 강합니다",
    "사람을 만나고 설득하고 분위기를 띄우는 일에 강합니다",
    "일정·자료·사람을 꼼꼼히 챙겨 팀을 안정시키는 데 강합니다",
    "규칙과 기준을 세워 마무리하고 품질을 지키는 데 강합니다",
    "정보를 모아 흐름을 읽고 전략을 짜는 데 강합니다"
  ];
  var TRAVEL_BY_OH = [
    "산·숲·공원 트레킹, 식물원, 북카페처럼 초록이 있는 곳",
    "축제·공연·야시장·노을 산책처럼 신나는 곳",
    "전통시장·한옥 카페·온천·흙길처럼 편안한 곳",
    "박물관·미술관·서점·정갈한 맛집처럼 정리된 곳",
    "바다·강·호수·찻집·비 오는 날 영화처럼 조용한 곳"
  ];
  var PARENTING_BY_OH = [
    "성장을 북돋는 말 — '해 봐, 방법을 같이 찾자'처럼 도전을 응원하는 말이 통해요",
    "칭찬과 관심 — 잘한 것을 바로 알아봐 주고 표현해 줄 때 마음이 열려요",
    "안정과 규칙 — 변하지 않는 생활 리듬과 약속이 마음을 놓이게 해요",
    "원칙과 예절 — 기준이 분명할 때 서로 편하고 신뢰가 생겨요",
    "경청과 지혜 — 바로 충고하기보다 끝까지 들어 주고 함께 생각할 때 통해요"
  ];
  var BRANCH_SHORT = {
    yuk: "육합 — 함께 있을 때 말이 자연스럽게 통하는 배우자궁입니다.",
    sam: "삼합 — 같은 목표를 향할 때 특히 좋은 배우자궁입니다.",
    chung: "충 — 생활 리듬이 달라 '끝까지 듣기'가 열쇠입니다.",
    hyung: "형 — 가까울수록 예의와 고마움 표현이 필요합니다.",
    hae: "해 — 작은 오해가 쌓이기 쉬워 중요한 말은 문자로 확인하세요.",
    pa: "파 — 약속 시간·장소를 미리 정하면 좋습니다.",
    same: "같은 일지 — 취향과 생활 리듬이 닮아 편안한 사이입니다.",
    "": "무난 — 대화를 쌓을수록 가까워지는 사이입니다."
  };
  var OH_REL_SHORT = {
    sang: "일간 상생 — 한쪽이 지치면 다른 쪽이 힘을 채워 줍니다.",
    sangR: "일간 상생 — 한쪽이 지치면 다른 쪽이 힘을 채워 줍니다.",
    bi: "일간 비화 — 공감대가 크고 약점도 닮았습니다.",
    geuk: "일간 상극 — 서로 다른 시각이 자극제가 되니 경계를 존중하세요."
  };
  var STEM_REL_SHORT = {
    hap: "천간 합 — 처음부터 말이 잘 통하는 사이입니다.",
    chung: "천간 충 — 말의 순서가 달라 '결론부터 vs 과정부터'를 맞춰 보세요.",
    same: "천간 비화 — 생각의 결이 닮아 설명이 짧아도 통해요.",
    "": "무난 — 대화를 쌓을수록 합이 맞아 갑니다."
  };
  var MONTH_REL_SHORT = {
    yuk: "월지 육합 — 일하는 현장의 호흡이 잘 맞습니다.",
    sam: "월지 삼합 — 같은 목표를 향할 때 팀워크가 살아납니다.",
    chung: "월지 충 — 업무 방식이 정면으로 갈릴 수 있어 기준을 문서로 맞추세요.",
    hyung: "월지 형 — 가까운 사이일수록 업무 경계를 존중하세요.",
    hae: "월지 해 — 작은 오해가 생기기 쉬워 보고는 글로 남기세요.",
    pa: "월지 파 — 일정·역할을 미리 정해 두면 좋습니다.",
    same: "월지 동일 — 일하는 리듬이 닮아 편하게 맞출 수 있습니다.",
    "": "무난 — 업무 기준을 맞춰 가면 점점 수월해집니다."
  };

  /* ─────────── 궁합 점수 (재미용 산정식) — 종류별 가중치 적용 ─────────── */
  function analyze(pa, pb, mode) {
    if (mode === "career") return analyzeCareer(pa);
    mode = (mode && MODE_WEIGHTS[mode]) ? mode : "couple";
    if (!pa || !pb) return null;
    var w = MODE_WEIGHTS[mode];
    var items = [];
    var total = 58;
    function add(key, delta, kind) {
      if (!delta) { items.push({ key: key, delta: 0, kind: "mid" }); return; }
      items.push({ key: key, delta: delta, kind: kind });
      total += delta;
    }
    function wt(base, weight) { return base ? Math.round(base * weight) : 0; }

    /* ① 일간 천간 */
    var sr = stemRel(pa.day.stem, pb.day.stem);
    if (sr === "hap") add("cp.rel.stem.hap", wt(10, w.stem), "good");
    else if (sr === "chung") add("cp.rel.stem.chung", wt(-7, w.stem), "bad");
    else if (sr === "same") add("cp.rel.stem.same", wt(2, w.stem), "mid");

    /* ② 일지 지지 */
    var br = pickBranchRel(pa.day.branch, pb.day.branch);
    if (br === "yuk") add("cp.rel.branch.yuk", wt(12, w.day), "good");
    else if (br === "sam") add("cp.rel.branch.sam", wt(8, w.day), "good");
    else if (br === "chung") add("cp.rel.branch.chung", wt(-10, w.day), "bad");
    else if (br === "hyung") add("cp.rel.branch.hyung", wt(-5, w.day), "bad");
    else if (br === "same") add("cp.rel.branch.same", wt(2, w.day), "mid");
    else if (br === "hae") add("cp.rel.branch.hae", wt(-3, w.day), "bad");
    else if (br === "pa") add("cp.rel.branch.pa", wt(-2, w.day), "bad");

    /* ③ 년지(띠) */
    var yr = pickBranchRel(pa.year.branch, pb.year.branch);
    if (yr === "yuk") add("cp.rel.year.yuk", wt(4, w.year), "good");
    else if (yr === "sam") add("cp.rel.year.sam", wt(3, w.year), "good");
    else if (yr === "chung") add("cp.rel.year.chung", wt(-4, w.year), "bad");
    else if (yr === "hyung") add("cp.rel.year.hyung", wt(-2, w.year), "bad");
    else if (yr === "same") add("cp.rel.year.same", wt(1, w.year), "mid");
    else if (yr === "hae") add("cp.rel.year.hae", wt(-1, w.year), "bad");

    /* ④ 일간 오행 상생·상극 */
    var or = ohRel(pa.ilganOH, pb.ilganOH);
    if (or === "bi") add("cp.rel.oh.bi", wt(3, w.oh), "mid");
    else if (or === "sang" || or === "sangR") add("cp.rel.oh.sang", wt(6, w.oh), "good");
    else add("cp.rel.oh.geuk", wt(-4, w.oh), "bad");

    /* ⑤ 오행 균형 (두 사람 합산) */
    var counts = [0, 0, 0, 0, 0], i;
    for (i = 0; i < 5; i++) counts[i] = (pa.elements[i] || 0) + (pb.elements[i] || 0);
    var present = 0, missing = [];
    for (i = 0; i < 5; i++) {
      if (counts[i] > 0) present += 1; else missing.push(i);
    }
    var balanceBase = present >= 5 ? 5 : (present - 3) * 2;
    var balanceDelta = wt(balanceBase, w.balance);
    add("cp.rel.balance", balanceDelta, balanceDelta >= 0 ? "good" : "bad");

    /* ⑥ 종류별 추가 항목 */
    var mr = pickBranchRel(pa.month.branch, pb.month.branch);
    var msr = stemRel(pa.month.stem, pb.month.stem);
    var roleA = (pa.ilganOH <= 1) ? "push" : "manage";
    var roleB = (pb.ilganOH <= 1) ? "push" : "manage";
    if (mode === "business") {
      var sa = careerProfile(pa).strength, sb = careerProfile(pb).strength;
      if ((sa === "strong" && sb === "weak") || (sa === "weak" && sb === "strong")) add("cp.rel.role.div", 6, "good");
      else if (sa === sb && sa === "strong") add("cp.rel.role.same", -2, "bad");
      else if (roleA !== roleB) add("cp.rel.role.div", 4, "good");
      else add("cp.rel.role.mid", 2, "good");
      if (br === "chung" || yr === "chung" || mr === "chung") add("cp.rel.contract", -4, "bad");
      else if (br === "yuk" || br === "sam" || yr === "yuk" || mr === "yuk") add("cp.rel.contract.ok", 3, "good");
      else add("cp.rel.contract.mid", 1, "mid");
    } else if (mode === "work") {
      var mk = mr === "yuk" || mr === "sam" ? "good" : (mr === "chung" ? "chung" : (mr === "hyung" || mr === "hae" || mr === "pa" ? "warn" : (mr === "same" ? "same" : "none")));
      if (mk === "good") add("cp.rel.month." + mr, 6, "good");
      else if (mk === "chung") add("cp.rel.month.chung", -6, "bad");
      else if (mk === "warn") add("cp.rel.month.warn", mr === "pa" ? -1 : -3, "bad");
      else if (mk === "same") add("cp.rel.month.same", 2, "mid");
      else add("cp.rel.month.none", 0, "mid");
      if (msr === "hap") add("cp.rel.mstem.hap", 4, "good");
      else if (msr === "chung") add("cp.rel.mstem.chung", -4, "bad");
      else if (msr === "same") add("cp.rel.mstem.same", 1, "mid");
    } else if (mode === "family") {
      if (or === "sang" || or === "sangR") add("cp.rel.care", 4, "good");
      else if (or === "geuk") add("cp.rel.care.warn", -2, "bad");
      if (yr === "yuk" || yr === "sam") add("cp.rel.gen.bond", 3, "good");
    } else if (mode === "friend") {
      if (br === "sam" || yr === "sam") add("cp.rel.travel", 4, "good");
      else if (br === "yuk" || yr === "yuk") add("cp.rel.travel.yuk", 3, "good");
    }

    total = Math.max(35, Math.min(98, Math.round(total)));

    var tier = total >= 90 ? 5 : total >= 80 ? 4 : total >= 70 ? 3 : total >= 60 ? 2 : 1;

    /* 핵심 키워드 (최대 3개) — 종류별 */
    var kws = [];
    function kw(k) { if (kws.indexOf(k) < 0 && kws.length < 3) kws.push(k); }
    if (mode === "couple") {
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
    } else if (mode === "business") {
      if (sr === "hap" || br === "yuk" || br === "sam" || yr === "yuk") kw("trust");
      if (or === "sang" || or === "sangR") kw("synergy");
      if (roleA !== roleB) kw("division");
      if (br === "chung" || yr === "chung" || mr === "chung") kw("contract");
      if (msr === "hap" || sr === "hap") kw("collab");
      if (present >= 5) kw("balance");
      if (or === "geuk") kw("respect");
      if (tier >= 4) kw("vision");
      if (tier <= 2) kw("patience");
    } else if (mode === "work") {
      if (mr === "yuk" || mr === "sam") kw("teamwork");
      if (msr === "hap" || sr === "hap" || mr === "yuk") kw("collab");
      if (sr === "chung" || mr === "chung") kw("honesty");
      if (or === "sang" || or === "sangR") kw("support");
      if (sr === "same" || msr === "same") kw("twin");
      if (br === "hyung" || br === "hae" || br === "pa" || mr === "hyung" || mr === "hae") kw("patience");
      if (or === "geuk") kw("respect");
      if (tier >= 4) kw("trust");
      if (tier <= 2) kw("talk");
    } else if (mode === "family") {
      if (or === "sang" || or === "sangR") kw("care");
      if (yr === "yuk" || yr === "sam" || br === "yuk") kw("bond");
      if (sr === "hap" || br === "yuk") kw("harmony");
      if (sr === "chung" || br === "chung" || yr === "chung") kw("honesty");
      if (br === "hyung" || br === "hae" || br === "pa") kw("patience");
      if (or === "geuk") kw("respect");
      if (tier >= 4) kw("long");
      if (tier <= 2) kw("talk");
    } else if (mode === "friend") {
      if (br === "sam" || yr === "sam") kw("travel");
      if (sr === "hap" || br === "yuk" || yr === "yuk") kw("fun");
      if (or === "sang" || or === "sangR") kw("support");
      if (sr === "chung" || br === "chung" || yr === "chung") kw("honesty");
      if (br === "hyung" || br === "hae" || br === "pa") kw("patience");
      if (or === "geuk") kw("respect");
      if (tier >= 4) kw("long");
      if (tier <= 2) kw("talk");
      if (!kws.length) kw("growth");
    }
    if (!kws.length) kw("growth");
    /* 종류별 기본 키워드로 빈칸을 채워 2~3개를 유지 */
    var kwFill = mode === "business" ? ["trust", "balance", "growth"] : mode === "work" ? ["collab", "trust", "growth"] : mode === "family" ? ["bond", "care", "talk"] : mode === "friend" ? ["fun", "trust", "long"] : [];
    for (var ki = 0; ki < kwFill.length && kws.length < 2; ki++) kw(kwFill[ki]);

    /* 부족한 오행 → 행운 요소 */
    var luckyEl;
    if (missing.length) luckyEl = missing[0];
    else luckyEl = (pa.ilganOH + 4) % 5; // 일간을 生하는 오행

    var an = {
      mode: mode,
      a: pa,
      b: pb,
      score: total,
      tier: tier,
      items: items,
      keywords: kws,
      counters: { stem: sr, dayBranch: br, yearBranch: yr, monthBranch: mr, monthStem: msr, oh: or },
      ohCounts: counts,
      missing: missing,
      luckyEl: luckyEl
    };
    an.insight = buildInsight(an);
    return an;
  }

  /* 무료 맛보기 — 종류별 핵심 분석 카드 (한국어 요약 문장) */
  function buildInsight(an) {
    var A = an.a, B = an.b, c = an.counters, lines = [];
    var na = nameOf(A, "첫 번째 사람"), nb = nameOf(B, "두 번째 사람");
    if (an.mode === "couple") {
      lines.push("💞 일지(배우자궁) " + A.day.ganji + " × " + B.day.ganji + " — " + BRANCH_SHORT[c.dayBranch]);
      lines.push("🌱 감정 교류 — " + OH_REL_SHORT[c.oh]);
      lines.push("🛠️ 갈등 해소 — " + (c.stem === "chung" || c.dayBranch === "chung" || c.dayBranch === "hyung" || c.dayBranch === "hae" || c.dayBranch === "pa" ? "충·형·해가 있어 통화보다 대면 대화가 좋습니다. '사실 → 내 느낌 → 부탁' 순서로 말해 보세요." : "큰 충돌 요인은 적은 편입니다. 하루 한 번 오늘 있었던 일을 나눠 보세요."));
      lines.push("⏳ 장기 인연 — " + (an.tier >= 4 ? "작은 약속을 지키는 습관이 인연을 오래 갑니다." : "기념일보다 매일의 짧은 안부가 인연을 길게 만듭니다."));
    } else if (an.mode === "business") {
      var sa = careerProfile(A).strength, sb = careerProfile(B).strength;
      lines.push("🧩 역할 분담 — " + na + " " + ROLE_SHORT[A.ilganOH] + " × " + nb + " " + ROLE_SHORT[B.ilganOH] + ". " + (sa === "strong" && sb !== "strong" ? na + "님이 추진(결정·대외), " + nb + "님이 관리(정산·검증)를 맡으면 균형이 맞습니다." : (sb === "strong" && sa !== "strong" ? nb + "님이 추진(결정·대외), " + na + "님이 관리(정산·검증)를 맡으면 균형이 맞습니다." : "역할 범위를 문서로 정해 두면 마찰이 줄어듭니다.")));
      lines.push("💰 금전·계약 — " + (c.dayBranch === "chung" || c.yearBranch === "chung" || c.monthBranch === "chung" ? "충이 있어 계약 조건·수익 배분을 말이 아니라 계약서에 숫자로 적어 두어야 합니다." : "큰 충은 적지만, 수익 배분·비용 처리·역할 범위는 처음부터 글로 남겨 두세요."));
      lines.push("🤝 시너지 — " + OH_REL_SHORT[c.oh] + " " + BRANCH_SHORT[c.dayBranch]);
      lines.push("📈 사업 리듬 — 주 1회 짧은 점검 회의, 월 1회 정산 회의가 최고의 동업 비결입니다.");
    } else if (an.mode === "work") {
      var polar = (A.day.stem % 2 === 0) ? "결론부터 말하는 편" : "과정과 배경부터 설명하는 편";
      var polarB = (B.day.stem % 2 === 0) ? "결론부터 말하는 편" : "과정과 배경부터 설명하는 편";
      lines.push("🗣️ 소통 — " + na + "님은 " + polar + ", " + nb + "님은 " + polarB + ". " + STEM_REL_SHORT[c.stem]);
      lines.push("📋 보고·피드백 — 보고는 '결론 → 이유 → 요청' 순서로, 피드백은 구체적인 행동 중심으로 주세요.");
      lines.push("⚡ 협업 — " + MONTH_REL_SHORT[c.monthBranch]);
      lines.push("🧭 거리 조절 — " + (c.dayBranch === "chung" || c.monthBranch === "chung" ? "의견이 정면으로 갈리면 그 자리에서 결론 내지 말고 자료를 확인한 뒤 다시 이야기하세요." : "업무 시간과 사적 대화의 경계를 존중하면 오래 편하게 일할 수 있습니다."));
    } else if (an.mode === "family") {
      lines.push("🌳 양육·존중 — " + na + "님에게는 " + PARENTING_BY_OH[A.ilganOH] + "; " + nb + "님에게는 " + PARENTING_BY_OH[B.ilganOH] + ".");
      lines.push("🏠 세대 균형 — 띠 " + A.year.ganji + "(" + A.year.animal + ") × " + B.year.ganji + "(" + B.year.animal + ") — " + BRANCH_SHORT[c.yearBranch] + " " + OH_REL_SHORT[c.oh]);
      lines.push("💬 화목 대화법 — '그럴 수 있겠다'라고 먼저 받아 주고, 충고는 한 가지씩만 꺼내세요.");
      lines.push("🍚 집안 화목 — 함께하는 식사 자리를 주 1회 이상 정해 두면 마음의 문이 열립니다.");
    } else if (an.mode === "friend") {
      var le = an.luckyEl;
      lines.push("🎒 여행·활동 — " + TRAVEL_BY_OH[le] + " 같은 곳이 두 분에게 잘 맞습니다.");
      lines.push("📏 거리 조절 — " + (c.stem === "chung" || c.dayBranch === "chung" ? "가까워질수록 부딪힐 수 있으니 서로의 일정과 시간을 존중하세요." : "적당한 거리를 두고 만나면 만날수록 반가운 사이입니다."));
      lines.push("🫂 우정 비결 — " + BRANCH_SHORT[c.dayBranch] + " " + OH_REL_SHORT[c.oh]);
      lines.push("✨ 함께하면 좋은 것 — " + OH_LUCK[le].color + " 계열의 소품, " + OH_LUCK[le].food + ".");
    } else if (an.mode === "career") {
      var pc = an.profile, top = an.top;
      lines.push("💪 강점 환경 — " + STRENGTH_TXT[pc.strength] + ". " + (pc.strength === "strong" ? "주도권을 쥐고 성과가 눈에 보이는 자리, " : (pc.strength === "weak" ? "멘토·시스템이 있고 팀으로 움직이는 자리, " : "역할이 분명하고 균형 잡힌 자리, ")) + OH_NAME[pc.favor[0]] + " 기운이 있는 곳이 잘 맞습니다.");
      lines.push("⚠️ 주의 환경 — " + (pc.excess !== null ? "" + OH_NAME[pc.excess] + " 기운이 과해 그 기운만 강한 곳(과로·경쟁만 치열한 곳)에서는 지치기 쉽습니다. " : "") + (pc.lacking.length ? OH_NAME[pc.lacking[0]] + " 기운이 부족해 그와 반대되는 환경은 피하고, 부족한 기운을 채워 주는 공부·자격을 함께하세요." : "오행이 고루 갖춰졌지만 한 분야에만 오래 갇히지 말고 균형을 챙기세요."));
      lines.push("🧩 일하는 방식 — " + (pc.tgTop[0] === "in" ? "인성(학습·자격·멘토)이 가장 강해 배우고 가르치는 일에서 힘을 냅니다." : pc.tgTop[0] === "sik" ? "식상(표현·기술·창의)이 가장 강해 만들고 보여 주는 일에서 힘을 냅니다." : pc.tgTop[0] === "jae" ? "재성(재물·영업·관리)이 가장 강해 돈과 사람을 움직이는 일에서 힘을 냅니다." : pc.tgTop[0] === "gwan" ? "관성(조직·규율·책임)이 가장 강해 맡은 자리를 끝까지 해내는 데 강합니다." : "비겁(독립·추진·동료)이 가장 강해 내 이름으로 시작하는 일에서 힘을 냅니다.") );
      lines.push("🗺️ 추천 분야 — 1순위 " + top[0].emoji + " " + top[0].ko + " (" + top[0].score + "%), 2순위 " + top[1].emoji + " " + top[1].ko + " (" + top[1].score + "%).");
    }
    return lines;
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

  var TG_KO = { bi: "비겁", sik: "식상", jae: "재성", gwan: "관성", in: "인성" };
  var TG_DESC = {
    bi: "비겁(比劫) — 자기 주관과 추진력, 동료와 함께 하는 힘",
    sik: "식상(食傷) — 표현·기술·창의, 만들어 내고 알리는 힘",
    jae: "재성(財星) — 재물·영업·현실 감각, 사람과 돈을 움직이는 힘",
    gwan: "관성(官星) — 책임·규율·조직, 맡은 자리를 지키는 힘",
    in: "인성(印星) — 학습·자격·멘토, 배우고 품어 주는 힘"
  };
  var DAYS_KO = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일", "일요일"];

  function nameOf(p, fallback) {
    return (p && p.name) ? p.name : fallback;
  }

  function personIntroLine(p, name) {
    return "【" + name + "】 일간 " + p.day.hanja + "(" + p.day.ganji + ") · " + OH_NAME[p.ilganOH] + " — " + OH_PERSONALITY[p.ilganOH] + " 일지 " + BRANCH_TRAIT[p.day.branch];
  }
  function pairShare(an, na, nb) {
    return {
      aLine: na + " · 년주 " + an.a.year.ganji + "(" + an.a.year.animal + "띠) · 일주 " + an.a.day.ganji,
      bLine: nb + " · 년주 " + an.b.year.ganji + "(" + an.b.year.animal + "띠) · 일주 " + an.b.day.ganji,
      score: an.score
    };
  }
  function roleDivisionLine(A, B, na, nb) {
    var sa = careerProfile(A), sb = careerProfile(B);
    var out = "역할 분담 — " + na + "님은 " + ROLE_STYLE[A.ilganOH] + ", " + nb + "님은 " + ROLE_STYLE[B.ilganOH] + "에 가깝습니다.";
    if (sa.strength === "strong" && sb.strength !== "strong") out += " " + na + "님이 추진(결정·대외)을, " + nb + "님이 관리(정산·검증)를 맡으면 균형이 맞습니다.";
    else if (sb.strength === "strong" && sa.strength !== "strong") out += " " + nb + "님이 추진(결정·대외)을, " + na + "님이 관리(정산·검증)를 맡으면 균형이 맞습니다.";
    else if (sa.strength === "strong" && sb.strength === "strong") out += " 두 분 모두 추진 기질이 강해 결정은 빠르지만 부딪히면 고집이 세집니다. 분야별 최종 결정권자를 미리 정해 두세요.";
    else out += " 두 분 모두 신중한 편이라 안정적이지만 실행이 늦어질 수 있습니다. 기한을 정하고 먼저 움직일 사람을 정해 두세요.";
    return out;
  }

  /* ── 💑 부부 · 연인 궁합 리포트 ── */
  function buildCoupleReport(an) {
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

    /* 5. 장기 인연 실천 팁 */
    var sec5 = [
      "① 매일 1분 안부 — 자고 나서 '잘 잤어?' 한마디면 그날의 온도가 달라집니다.",
      "② 고마움은 말로 — 속으로 알면서 말하지 않으면 상대는 모릅니다. 하루 한 번 구체적으로 칭찬해 주세요.",
      "③ 다툰 날은 하루 안에 — 누가 먼저인지보다 다시 대화를 시작하는 용기가 더 중요합니다.",
      "④ 각자의 시간을 존중 — 혼자만의 취미·산책 시간을 서로 보장해 주면 함께 있는 시간이 더 즐거워집니다.",
      "⑤ 작은 약속을 지키기 — 센 기념일보다 사소한 약속을 지키는 습관이 인연을 오래 갑니다."
    ];

    return {
      sections: [
        { key: "cp.paid.1t", paras: sec1 },
        { key: "cp.paid.2t", paras: sec2 },
        { key: "cp.paid.3t", paras: sec3 },
        { key: "cp.paid.4t", paras: sec4 },
        { key: "cp.sec.couple.5", paras: sec5 }
      ],
      greetings: GREETINGS,
      shareCard: pairShare(an, na, nb)
    };
  }

  /* ── 💼 동업 · 비즈니스 파트너 궁합 리포트 ── */
  function buildBusinessReport(an) {
    var A = an.a, B = an.b, c = an.counters;
    var na = nameOf(A, "첫 번째 사람"), nb = nameOf(B, "두 번째 사람");
    var eA = A.ilganOH, eB = B.ilganOH, or = c.oh;
    var pa = careerProfile(A), pb = careerProfile(B);
    var anyChung = c.dayBranch === "chung" || c.yearBranch === "chung" || c.monthBranch === "chung";
    var le = an.luckyEl, lk = OH_LUCK[le];

    var sec1 = [
      personIntroLine(A, na),
      personIntroLine(B, nb),
      "역할 성향 — " + na + "님은 " + ROLE_STYLE[eA] + ", " + nb + "님은 " + ROLE_STYLE[eB] + "에 가깝습니다.",
      roleDivisionLine(A, B, na, nb),
      "일간 세력 — " + na + "님은 " + STRENGTH_TXT[pa.strength] + " (비겁·인성 비중 " + pa.strengthPct + "%). " + nb + "님은 " + STRENGTH_TXT[pb.strength] + " (비중 " + pb.strengthPct + "%).",
      "강점 십신 — " + na + "님은 " + TG_KO[pa.tgTop[0]] + "(" + pa.tgPct[pa.tgTop[0]] + "%)·" + TG_KO[pa.tgTop[1]] + "(" + pa.tgPct[pa.tgTop[1]] + "%) 기운이 강해 " + TG_DESC[pa.tgTop[0]].split("— ")[1] + "에서 힘을 냅니다. " + nb + "님은 " + TG_KO[pb.tgTop[0]] + "(" + pb.tgPct[pb.tgTop[0]] + "%)·" + TG_KO[pb.tgTop[1]] + "(" + pb.tgPct[pb.tgTop[1]] + "%) 기운이 강합니다."
    ];

    var sec2 = [
      anyChung
        ? "⚠️ 지지에 충(沖)이 있어 의사결정 속도와 기준이 정면으로 갈릴 수 있습니다. 계약 조건·수익 배분·역할 범위를 말이 아니라 계약서에 숫자로 적어 두는 것이 안전합니다."
        : "충(沖)이 크지 않아 큰 틀의 의사결정은 잘 맞습니다. 다만 가까운 사이일수록 조건을 흐리게 넘기기 쉬우니 수익 배분·비용 처리·역할 범위는 처음부터 글로 남겨 두세요.",
      "초기 자본 — 각자 부담 비율과 손실 분담을 정하고, 사업 통장은 따로 만들어 개인 카드와 섞지 마세요.",
      "정산 주기 — 주 1회 영수증 정리, 월 1회 정산 회의를 고정 일정으로 잡으면 돈 문제로 서운할 일이 줄어듭니다.",
      or === "geuk" ? "일간 오행이 상극이라 돈 쓰는 기준이 다릅니다. 지출은 '금액·목적·승인자' 세 칸으로 적어 공유하세요." : "지출 결정이 어긋날 때는 감정 대신 숫자와 자료로 확인하세요.",
      c.monthStem === "chung" ? "월간(사회궁)에 충이 있어 계약서 문구 해석이 다를 수 있습니다. 서명 전에 같은 문장을 소리 내어 확인하세요." : "구두 약속은 반드시 문자로 한 번 더 확인해 남겨 두세요.",
      "세금·신고 — 부가세·종합소득세 일정은 한 사람만 알지 말고 두 사람이 함께 달력에 올려 두세요."
    ];

    var sec3 = [
      "시너지 포인트 — " + (c.dayBranch === "yuk" ? "일지 육합: 손발이 잘 맞아 말보다 행동으로 통해요." : c.dayBranch === "sam" ? "일지 삼합: 같은 목표를 향할 때 힘이 배로 납니다." : c.dayBranch === "chung" ? "일지 충: 서로 다른 강점(기획 vs 실행)을 살려 역할을 쪼개면 오히려 보완됩니다." : c.dayBranch === "hyung" ? "일지 형: 가까울수록 권한과 경계를 문서로 정해 두세요." : "서로 다른 강점을 인정하고 역할로 나누면 힘이 합쳐집니다."),
      "오행 시너지 — " + OH_REL_SHORT[or],
      "신뢰 유지 — 약속한 시간·정산일·마감일을 지키는 것이 최고의 신뢰 쌓기입니다. 작은 약속일수록 기록해 두세요.",
      "정기 점검 — 주 1회 30분 '지난주 결과 → 이번 주 할 일 → 막힌 것'만 확인하는 짧은 회의가 가장 효과적입니다.",
      "역할별 보고 형식 — 영업은 숫자로, 관리·정산은 표로 정해 두면 서로 확인할 시간이 줄어듭니다.",
      "갈등이 생기면 — '사람'이 아니라 '안건'을 탓하는 회의 규칙을 정해 두세요. 회의록에 결정과 담당자를 남기면 같은 일로 또 다투지 않습니다."
    ];

    var sec4 = [
      "두 분의 사업에 더해 주면 좋은 오행은 " + OH_NAME[le] + "입니다." + (an.missing.length ? " (두 분 사주를 합쳐 볼 때 " + an.missing.map(function (i) { return OH_NAME[i]; }).join("·") + " 기운이 비어 있어요.)" : " (오행이 고루 갖춰져 있어 보완 기운을 골랐어요.)"),
      "사업장·명함·간판 컬러 — " + lk.color + " 계열",
      "협상·계약 자리 음식 — " + lk.food,
      "거래처·고객 미팅 전 머리를 식히는 장소 — " + lk.date,
      "협상·계약에 좋은 요일(재미로) — " + DAYS_KO[(an.score + A.day.index + B.day.index) % 7] + " · 중요한 미팅은 오전에 잡고, 결정은 서류로 남기세요.",
      "행운의 숫자(재미로) — " + ((an.score + A.day.index + B.day.index) % 9 + 1)
    ];

    var sec5 = [
      "① 계약서에 역할·지분·정산·분쟁 해결 절차를 숫자로 적는다.",
      "② 사업 통장 하나만 쓰고 개인 카드와 섞지 않는다.",
      "③ 월 1회 정산 회의와 주 1회 30분 점검 회의를 달력에 고정한다.",
      "④ 중요한 대화는 대면한 뒤 메일·문자로 요약해 서로 같은 내용을 확인한다.",
      "⑤ 3개월마다 '이대로 계속할지'를 점검하고, 안 맞으면 역할을 먼저 바꿔 본다."
    ];

    return {
      sections: [
        { key: "cp.sec.business.1", paras: sec1 },
        { key: "cp.sec.business.2", paras: sec2 },
        { key: "cp.sec.business.3", paras: sec3 },
        { key: "cp.sec.business.4", paras: sec4 },
        { key: "cp.sec.business.5", paras: sec5 }
      ],
      greetings: GREETINGS,
      shareCard: pairShare(an, na, nb)
    };
  }

  /* ── 🏢 직장 상사 · 동료 궁합 리포트 ── */
  function buildWorkReport(an) {
    var A = an.a, B = an.b, c = an.counters;
    var na = nameOf(A, "첫 번째 사람"), nb = nameOf(B, "두 번째 사람");
    var eA = A.ilganOH, eB = B.ilganOH, or = c.oh;
    var pa = careerProfile(A), pb = careerProfile(B);
    var le = an.luckyEl, lk = OH_LUCK[le];
    var polar = c.stem;

    var sec1 = [
      personIntroLine(A, na),
      personIntroLine(B, nb),
      "일하는 스타일 — " + na + "님은 " + WORK_STYLE_BY_OH[eA] + ". " + nb + "님은 " + WORK_STYLE_BY_OH[eB] + ".",
      "강점 십신 — " + na + "님은 " + TG_KO[pa.tgTop[0]] + "(" + pa.tgPct[pa.tgTop[0]] + "%), " + nb + "님은 " + TG_KO[pb.tgTop[0]] + "(" + pb.tgPct[pb.tgTop[0]] + "%) 기운이 가장 강합니다. " + TG_DESC[pa.tgTop[0]] + " / " + TG_DESC[pb.tgTop[0]],
      "일간 세력 — " + na + "님은 " + STRENGTH_TXT[pa.strength] + ". " + nb + "님은 " + STRENGTH_TXT[pb.strength] + "."
    ];

    var sec2 = [
      "말하는 방식 — " + na + "님은 " + (A.day.stem % 2 === 0 ? "양간(甲丙戊庚壬)으로 결론과 방향을 먼저 말하는 스타일" : "음간(乙丁己辛癸)으로 배경과 과정을 차분히 설명하는 스타일") + ", " + nb + "님은 " + (B.day.stem % 2 === 0 ? "양간으로 결론부터 말하는 스타일" : "음간으로 과정부터 설명하는 스타일") + "입니다.",
      STEM_REL_SHORT[polar],
      "월간(사회궁) — " + (c.monthStem === "hap" ? "합을 맺어 업무 이야기가 잘 통합니다." : c.monthStem === "chung" ? "충이 있어 보고 문장이 어긋나기 쉽습니다. 숫자·일정·마감은 표로 공유하세요." : c.monthStem === "same" ? "비화로 업무 감각이 닮아 설명이 짧아도 통해요." : "무난 — 보고 형식을 맞춰 가면 점점 수월해집니다."),
      "보고는 이렇게 — '결론 → 이유 → 요청' 세 줄로 정리하면 양쪽 모두 시간이 줄어듭니다.",
      "피드백은 이렇게 — '어제 그 문서 덕분에 확인이 빨랐어요'처럼 구체적인 행동 중심으로 칭찬하고, 고칠 점은 한 번에 하나만 꺼내세요."
    ];

    var sec3 = [
      MONTH_REL_SHORT[c.monthBranch],
      BRANCH_SHORT[c.dayBranch],
      "역할 분담 — " + na + "님이 " + (eA <= 1 ? "아이디어·대외 협의" : "정리·마감·검증") + "를, " + nb + "님이 " + (eB <= 1 ? "아이디어·대외 협의" : "정리·마감·검증") + "를 맡으면 강점이 살아납니다.",
      "업무 분담 규칙 — 마감일과 담당자를 문서 한 곳에 적고, 서로의 일이 막혔을 때 물어볼 순서를 정해 두세요.",
      "회의 운영 — 회의 전 안건을 3개 이하로 적어 공유하고, 회의 후 결정 사항을 한 줄로 남기면 협업 효율이 크게 올라갑니다."
    ];

    var sec4 = [];
    if (c.dayBranch === "chung" || c.monthBranch === "chung" || c.stem === "chung") sec4.push("충(沖) — 의견이 정면으로 갈리면 그 자리에서 결론 내지 말고 자료를 확인한 뒤 하루 뒤 다시 이야기하세요.");
    if (c.dayBranch === "hyung" || c.monthBranch === "hyung" || c.dayBranch === "hae") sec4.push("형·해(刑·害) — 업무 시간과 사적 대화의 경계를 분명히 하면 편하게 오래 일할 수 있습니다.");
    if (or === "geuk") sec4.push("오행 상극 — 나와 일하는 방식이 다르다고 단정하지 말고, '이 사람은 이렇게 하는 사람'이라고 인정해 주세요.");
    if (!sec4.length) sec4.push("크게 부딪힐 요소는 적은 편입니다. 다만 친해진 뒤 예의를 잃지 않도록 업무에서는 고마움과 부탁을 말로 표현해 주세요.");
    sec4.push("거리 조절 팁 — 서로의 업무 시간을 존중하고, 급한 요청은 구두보다 메시지로 남겨 상대의 일정을 확인하게 하세요.");

    var sec5 = [
      "두 분에게 어울리는 보완 오행은 " + OH_NAME[le] + "입니다.",
      "책상·필기구·소품 컬러 — " + lk.color,
      "점심·회식 메뉴 — " + lk.food,
      "머리를 쉬게 하는 장소 — " + lk.date,
      "기분 좋은 날(재미로) — " + DAYS_KO[(an.score + A.day.index + B.day.index) % 7] + ", 행운의 숫자 " + ((an.score + A.day.index + B.day.index) % 9 + 1),
      "",
      "실천 팁 —",
      "① 보고는 '결론 → 이유 → 요청' 세 줄로 정리한다.",
      "② 마감일·담당자를 문서 한 곳에 적어 서로 확인한다.",
      "③ 칭찬은 구체적으로, 고칠 점은 한 번에 하나만 전한다.",
      "④ 갈등은 그 자리에서 결론 내지 말고 자료를 확인한 뒤 다시 이야기한다.",
      "⑤ 업무 시간 이후의 연락은 다음 날 첫 업무로 미뤄 두는 규칙을 정한다."
    ];

    return {
      sections: [
        { key: "cp.sec.work.1", paras: sec1 },
        { key: "cp.sec.work.2", paras: sec2 },
        { key: "cp.sec.work.3", paras: sec3 },
        { key: "cp.sec.work.4", paras: sec4 },
        { key: "cp.sec.work.5", paras: sec5 }
      ],
      greetings: GREETINGS,
      shareCard: pairShare(an, na, nb)
    };
  }

  /* ── 👨‍👩‍👧 부모 · 자녀 (가족) 궁합 리포트 ── */
  function buildFamilyReport(an) {
    var A = an.a, B = an.b, c = an.counters;
    var na = nameOf(A, "첫 번째 사람"), nb = nameOf(B, "두 번째 사람");
    var eA = A.ilganOH, eB = B.ilganOH, or = c.oh;
    var le = an.luckyEl, lk = OH_LUCK[le];

    var sec1 = [
      personIntroLine(A, na),
      personIntroLine(B, nb),
      "존중 포인트 — " + na + "님에게 잘 통하는 말은 " + PARENTING_BY_OH[eA] + ". " + nb + "님에게 잘 통하는 말은 " + PARENTING_BY_OH[eB] + ".",
      "오행 관계 — " + OH_REL_SHORT[or],
      "양육·존중의 기본 — 고치는 말보다 '먼저 들어 주기'가 가족 사이의 가장 좋은 대화법입니다."
    ];

    var sec2 = [
      "세대의 띠 — " + na + "님은 " + A.year.ganji + "(" + A.year.animal + "띠), " + nb + "님은 " + B.year.ganji + "(" + B.year.animal + "띠)입니다. " + BRANCH_SHORT[c.yearBranch],
      "세대 간 오행 균형 — 두 분의 사주를 합치면 " + OH_NAME[le] + " 기운이 보완됩니다." + (an.missing.length ? " (비어 있는 기운: " + an.missing.map(function (i) { return OH_NAME[i]; }).join("·") + ")" : ""),
      "대화법 — 요즘 이야기로 시작하고, 충고는 한 가지씩만 꺼내세요. '그럴 수 있겠다'라고 먼저 받아 주면 마음의 문이 열립니다.",
      "서로의 언어 — 나이 든 쪽은 '내가 어렸을 때'보다 '요즘은 어떤지'를, 젊은 쪽은 '그때는 어땠는지'를 물어보세요.",
      "중요한 이야기 — 돈·건강·진로처럼 무거운 이야기는 식사 중이 아니라 차분한 시간에, 한 번에 하나만 꺼내세요."
    ];

    var sec3 = [];
    if (c.dayBranch && BRANCH_CONFLICT[c.dayBranch]) sec3.push(BRANCH_CONFLICT[c.dayBranch]);
    if (c.yearBranch === "chung") sec3.push("띠가 서로 충이라 살아온 환경과 세대 감각이 다릅니다. 상대의 경험을 '그럴 수 있겠다'고 먼저 받아 주세요.");
    if (c.dayBranch === "chung") sec3.push("일지 충 — 서로의 생활 방식이 정반대일 수 있습니다. 부모·자녀의 생활 리듬(식사·취침·휴대폰)은 규칙을 함께 정해 보세요.");
    if (c.stem === "chung") sec3.push("천간 충 — 말의 방식이 세게 느껴질 수 있습니다. '사실 → 내 마음 → 부탁' 순서로 말해 보세요.");
    if (or === "geuk") sec3.push("오행 상극 — 서로를 바꾸려 들기보다 '이 나이에는 이렇게 하는구나' 하고 인정해 주는 것이 가장 좋은 해결법입니다.");
    if (!sec3.length) sec3.push("크게 부딪힐 요소는 적은 편입니다. 익숙함에 고마움을 잊지 않는 것이 화목의 비결입니다.");
    sec3.push("화해법 — 다툰 뒤에는 이유를 따지기보다 밥 한 끼·차 한 잔을 먼저 건네 보세요. 가족은 대화가 다시 시작되면 금방 풀립니다.");

    var sec4 = [
      "집안에 더해 주면 좋은 오행은 " + OH_NAME[le] + "입니다." + (an.missing.length ? " (두 분 사주를 합쳐 볼 때 " + an.missing.map(function (i) { return OH_NAME[i]; }).join("·") + " 기운이 비어 있어요.)" : ""),
      "집안 소품·식탁 컬러 — " + lk.color,
      "함께 나눌 음식 — " + lk.food,
      "가족 나들이 — " + lk.date,
      "화목한 날(재미로) — " + DAYS_KO[(an.score + A.day.index + B.day.index) % 7] + ", 행운의 숫자 " + ((an.score + A.day.index + B.day.index) % 9 + 1)
    ];

    var sec5 = [
      "① 밥상에서 하루 한 가지씩 오늘 있었던 일을 나눈다.",
      "② 고마움은 '고맙다'는 말로 직접 표현한다.",
      "③ 충고는 한 번에 하나만, 말투는 부드럽게.",
      "④ 가족 각자의 시간과 취미를 존중한다.",
      "⑤ 한 달에 한 번은 세대가 함께하는 외출이나 식사를 정해 둔다."
    ];

    return {
      sections: [
        { key: "cp.sec.family.1", paras: sec1 },
        { key: "cp.sec.family.2", paras: sec2 },
        { key: "cp.sec.family.3", paras: sec3 },
        { key: "cp.sec.family.4", paras: sec4 },
        { key: "cp.sec.family.5", paras: sec5 }
      ],
      greetings: GREETINGS,
      shareCard: pairShare(an, na, nb)
    };
  }

  /* ── 🤝 친구 · 우정 · 여행 파트너 궁합 리포트 ── */
  function buildFriendReport(an) {
    var A = an.a, B = an.b, c = an.counters;
    var na = nameOf(A, "첫 번째 사람"), nb = nameOf(B, "두 번째 사람");
    var eA = A.ilganOH, eB = B.ilganOH, or = c.oh;
    var le = an.luckyEl, lk = OH_LUCK[le];

    var sec1 = [
      personIntroLine(A, na),
      personIntroLine(B, nb),
      "우정 스타일 — " + na + "님은 " + ROLE_STYLE[eA] + ", " + nb + "님은 " + ROLE_STYLE[eB] + "에 가깝습니다.",
      "오행 관계 — " + OH_REL_SHORT[or],
      "친구 사이의 기본 — 서로의 일정과 사정을 묻지 않고도 편하게 만날 수 있는 거리가 좋은 우정입니다."
    ];

    var sec2 = [
      "잘 맞는 활동 — " + TRAVEL_BY_OH[le] + " 같은 곳이 두 분에게 잘 맞습니다.",
      "여행 스타일 — " + na + "님은 " + TRAVEL_BY_OH[eA] + "을 좋아하고, " + nb + "님은 " + TRAVEL_BY_OH[eB] + "을 좋아합니다. 여행지는 두 곳을 번갈아 정해 보세요.",
      "일지 관계 — " + BRANCH_SHORT[c.dayBranch],
      "함께 가기 좋은 여행(재미로) — " + DAYS_KO[(an.score + A.day.index + B.day.index) % 7] + " 출발, 행운의 숫자 " + ((an.score + A.day.index + B.day.index) % 9 + 1),
      "여행 약속 — 예산·일정·역할(예약·운전·식사)을 출발 전에 정해 두면 여행에서 다투지 않습니다."
    ];

    var sec3 = [];
    if (c.dayBranch && BRANCH_CONFLICT[c.dayBranch]) sec3.push(BRANCH_CONFLICT[c.dayBranch]);
    if (c.stem === "chung") sec3.push("천간 충 — 말의 속도가 달라 오해가 생길 수 있습니다. 농담이 지나치면 사과하는 습관을 들이세요.");
    if (c.yearBranch === "chung") sec3.push("띠가 서로 충이라 좋아하는 놀이·취향이 달라도 재미있는 법을 서로 가르쳐 줄 수 있습니다.");
    if (or === "geuk") sec3.push("오행 상극 — 서로를 바꾸려 들지 말고 '이 친구는 이렇게 노는구나' 하고 인정해 주세요.");
    if (!sec3.length) sec3.push("크게 부딪힐 요소는 적은 편입니다. 다만 친해질수록 약속 시간을 지키는 예의는 잊지 마세요.");
    sec3.push("거리 조절 팁 — 연락 빈도와 만남 주기는 서로의 상황에 맞게 조절하고, 돈이 오가는 일은 미리 정해 두세요.");
    sec3.push("갈등 해소 — 다툰 뒤에는 먼저 '밥 먹었어?' 같은 가벼운 말로 안부를 건네 보세요.");

    var sec4 = [
      "함께하면 좋은 오행은 " + OH_NAME[le] + "입니다." + (an.missing.length ? " (두 분 사주를 합쳐 볼 때 " + an.missing.map(function (i) { return OH_NAME[i]; }).join("·") + " 기운이 비어 있어요.)" : ""),
      "행운의 컬러 — " + lk.color,
      "함께 먹기 좋은 음식 — " + lk.food,
      "가볼 만한 곳 — " + lk.date,
      "행운의 숫자(재미로) — " + ((an.score + A.day.index + B.day.index) % 9 + 1)
    ];

    var sec5 = [
      "① 서로의 일정과 시간을 존중한다.",
      "② 만나면 사진·기념품보다 함께한 이야기를 남긴다.",
      "③ 돈이 오가는 일은 미리 정하고, 빌린 것은 빨리 갚는다.",
      "④ 연락이 뜸해도 서운해하지 말고 먼저 안부를 건넨다.",
      "⑤ 1년에 한 번은 함께 여행이나 식사를 정해 둔다."
    ];

    return {
      sections: [
        { key: "cp.sec.friend.1", paras: sec1 },
        { key: "cp.sec.friend.2", paras: sec2 },
        { key: "cp.sec.friend.3", paras: sec3 },
        { key: "cp.sec.friend.4", paras: sec4 },
        { key: "cp.sec.friend.5", paras: sec5 }
      ],
      greetings: GREETINGS,
      shareCard: pairShare(an, na, nb)
    };
  }

  /* ── 🧭 나 × 직업 · 적성 궁합 리포트 (1인 단독) ── */
  var ILGAN_TRAIT = [
    "甲木 — 리더십과 개척정신. 곧게 뻗어 나가며 새로운 일을 시작하는 힘이 있습니다.",
    "乙木 — 유연함과 끈기. 환경에 맞춰 뻗어 나가며 사람과 사람을 잇는 데 강합니다.",
    "丙火 — 열정과 표현력. 밝게 빛나며 사람을 끌어당기는 힘이 있습니다.",
    "丁火 — 섬세함과 집중력. 한 가지에 깊이 파고들어 완성도를 높입니다.",
    "戊土 — 신뢰와 중재. 큰 산처럼 든든하게 자리를 지키고 사람을 품습니다.",
    "己土 — 포용과 실무. 세밀하게 챙기고 실생활을 안정시키는 데 강합니다.",
    "庚金 — 결단과 실행. 옳다고 생각한 일은 빠르게 밀어붙입니다.",
    "辛金 — 정교함과 완성도. 작은 차이도 놓치지 않고 다듬어 냅니다.",
    "壬水 — 지혜와 유연성. 큰 흐름을 읽고 판을 설계하는 데 강합니다.",
    "癸水 — 직관과 기획. 작은 변화도 먼저 감지하고 준비합니다."
  ];

  function buildCareerReport(an) {
    var P = an.a, pc = an.profile;
    var na = nameOf(P, "나");
    var top = an.top;
    var le = pc.favor[0], lk = OH_LUCK[le];

    /* ① 일간 기질 & 강점 */
    var sec1 = [
      "【" + na + "】 일간 " + P.day.hanja + "(" + P.day.ganji + ") · " + OH_NAME[P.ilganOH] + " — " + ILGAN_TRAIT[P.day.stem] + " " + OH_PERSONALITY[P.ilganOH] + " 일지 " + BRANCH_TRAIT[P.day.branch],
      "년주 " + P.year.hanja + "(" + P.year.animal + "띠) · 월주 " + P.month.hanja + " · 일주 " + P.day.hanja + (P.hourPillar ? " · 시주 " + P.hourPillar.hanja : " (시주 미입력)") + " — 지지와 천간의 기운을 합친 오행 분포는 " + OH_NAME.join(" ") + " 순으로 " + P.elements.join(":") + "개입니다.",
      "일간 세력 — " + STRENGTH_TXT[pc.strength] + " (비겁·인성 비중 " + pc.strengthPct + "%). " + (pc.strength === "strong" ? "에너지가 넘쳐 주도권을 쥐는 자리, 성과가 눈에 보이는 자리에서 강점을 발휘합니다." : pc.strength === "weak" ? "혼자 밀어붙이기보다 멘토·자격·시스템을 등에 업고 팀으로 움직일 때 실력이 나옵니다." : "강하지도 약하지도 않아 어떤 환경에서도 균형을 잡고 오래 갑니다."),
      "강점 요약 — " + (pc.strength === "strong" ? "밀어붙이는 추진력과 주도권이 가장 큰 강점입니다. 결정하고 이끄는 자리에서 빛납니다." : pc.strength === "weak" ? "사람과 시스템을 얻어 실력을 키우는 흡수력, 협업 감각이 가장 큰 강점입니다." : "상황에 따라 밀고 당기는 균형 감각이 가장 큰 강점입니다."),
      "보완 오행 — " + OH_NAME[le] + " 기운을 일과 환경에 더하면 균형이 잡힙니다." + (pc.excess !== null ? " " + OH_NAME[pc.excess] + " 기운이 과해 그 기운만 강한 환경에서는 쉽게 지칩니다." : "") + (pc.lacking.length ? " 비어 있는 기운: " + pc.lacking.map(function (i) { return OH_NAME[i]; }).join("·") + " — 관련 분야를 취미·부업·공부로 채워 보세요." : "")
    ];

    /* ② 십신으로 보는 일하는 방식 */
    var tgLine = TG_GROUPS.map(function (g) { return TG_KO[g] + " " + pc.tgPct[g] + "%"; }).join(" · ");
    var sec2 = [
      "십신 분포(일간 " + P.day.hanja + " 기준) — " + tgLine,
      TG_DESC[pc.tgTop[0]] + (" (") + pc.tgPct[pc.tgTop[0]] + "%) — 가장 강한 기운이 일하는 방식의 중심이 됩니다. " + (pc.tgTop[0] === "in" ? "배우고 자격을 쌓고 가르치는 일, 콘텐츠·연구·상담처럼 지식을 다루는 일이 잘 맞습니다." : pc.tgTop[0] === "sik" ? "표현하고 만들어 보여 주는 일, 기술·창작·강의처럼 결과물이 남는 일이 잘 맞습니다." : pc.tgTop[0] === "jae" ? "판매·영업·사업처럼 사람과 돈을 움직이는 일, 결과가 숫자로 보이는 일이 잘 맞습니다." : pc.tgTop[0] === "gwan" ? "조직·행정·관리처럼 규칙과 책임이 분명한 일이 잘 맞습니다." : "독립·1인 사업·현장 지도처럼 내 판단으로 밀어붙이는 일이 잘 맞습니다."),
      TG_DESC[pc.tgTop[1]] + " (" + pc.tgPct[pc.tgTop[1]] + "%) — 두 번째로 강한 기운으로, 위의 일에 이 기운을 더하면 강점이 배가 됩니다.",
      "일하는 방식 요약 — " + (pc.strength === "strong" ? "결정은 내가 하고 결과로 증명하는 스타일입니다. 위임과 기록 습관을 들이면 더 큰일을 맡을 수 있습니다." : pc.strength === "weak" ? "좋은 스승·자격·시스템을 만나면 빠르게 성장하는 스타일입니다. 혼자 모든 것을 감당하려 하지 마세요." : "상황에 따라 추진과 조율을 오가는 균형형입니다. 강점 분야를 하나만 정해 깊이 파 보세요."),
      "정리 — " + TG_KO[pc.tgTop[0]] + " 기운이 가장 강하므로 " + top[0].ko + " 분야에서 " + TG_KO[pc.tgTop[0]] + "의 장점이 가장 크게 발휘됩니다."
    ];

    /* ③ 추천 분야 Top 5 & 매칭 점수 */
    var sec3 = [];
    top.forEach(function (job, i) {
      var elNames = job.els.map(function (e) { return OH_NAME[e]; }).join("·");
      var tgNames = job.tg.map(function (g) { return TG_KO[g]; }).join("·");
      sec3.push(
        (i + 1) + "순위 " + job.emoji + " " + job.ko + " — 매칭 " + job.score + "% · " + job.tag + ". " +
        "이 분야는 " + elNames + " 기운과 " + tgNames + " 기운을 씁니다. " + na + "님 사주에는 " + job.els.map(function (e) { return OH_NAME[e] + " " + (P.elements[e] || 0) + "개"; }).join(", ") + "가 있고 " + tgNames + " 기운이 " + job.tg.map(function (g) { return pc.tgPct[g] + "%"; }).join("·") + "라서 " + job.score + "%의 적합도가 나왔습니다."
      );
    });
    sec3.push("점수 읽는 법 — 매칭 점수는 일간 오행·보완 오행·십신 비중·신강/신약을 합산한 재미 지수입니다. 1순위를 바로 직업으로 삼기보다, 2~3순위 분야를 자격증·부업·소규모 프로젝트로 먼저 시험해 보세요.");

    /* ④ 강점 환경 vs 주의 환경 */
    var envGood = [];
    if (pc.strength === "strong") envGood.push("주도권을 쥐고 결정할 수 있는 자리, 성과가 눈에 보이는 곳");
    else if (pc.strength === "weak") envGood.push("멘토·시스템이 갖춰진 곳, 팀으로 움직이는 곳");
    else envGood.push("역할이 분명하고 균형 잡힌 곳");
    envGood.push(OH_NAME[pc.favor[0]] + " 기운이 있는 환경(예: " + TRAVEL_BY_OH[pc.favor[0]] + ")");
    if (top[0].tg.indexOf("in") >= 0) envGood.push("자격·교육을 인정해 주는 기관");
    if (top[0].tg.indexOf("sik") >= 0) envGood.push("결과물을 보여 줄 수 있는 무대");
    if (top[0].tg.indexOf("jae") >= 0) envGood.push("성과가 수익과 연결되는 구조");
    if (top[0].tg.indexOf("gwan") >= 0) envGood.push("규칙과 책임이 분명한 조직");
    if (top[0].tg.indexOf("bi") >= 0) envGood.push("내 이름으로 시작할 수 있는 독립 환경");

    var envBad = [];
    if (pc.excess !== null) envBad.push(OH_NAME[pc.excess] + " 기운만 강한 곳 — 과로·경쟁만 치열한 곳에서는 지치기 쉽습니다");
    if (pc.lacking.length) envBad.push(OH_NAME[pc.lacking[0]] + " 기운이 부족해 그와 반대되는 환경은 피하는 것이 좋습니다");
    if (pc.strength === "weak") envBad.push("혼자 모든 책임을 지는 자리 — 초기에는 피하는 것이 안전합니다");
    if (pc.strength === "strong") envBad.push("세세한 간섭이 많은 자리 — 자율성을 주지 않으면 스트레스가 큽니다");
    envBad.push("물리적 소진이 큰 환경(장시간 이동·교대 근무)은 체력 안배가 먼저입니다");

    var sec4 = [
      "💪 강점 환경 — " + envGood.join(" / ") + ".",
      "⚠️ 주의 환경 — " + envBad.join(" / ") + ".",
      "일하는 리듬 — " + (P.day.stem % 2 === 0 ? "오전에 집중력이 높은 양간 스타일이니 중요한 결정·계약은 오전에 잡으세요." : "차분히 정리하는 음간 스타일이니 중요한 일은 자료를 정리한 뒤 오후에 결정하세요."),
      "직장·사업 선택 기준 — " + (top[0].score >= 85 ? "1순위 분야가 사주와 잘 맞습니다. 관련 자격·경력을 바로 키워 보세요." : "1순위 분야를 목표로 하되, 2~3순위를 함께 열어 두고 경험을 쌓으며 좁혀 가세요.")
    ];

    /* ⑤ 직업 실천 팁 */
    var sec5 = [
      "① 1순위 분야 " + top[0].ko + "의 자격증·교육 하나를 올해 안에 시작한다.",
      "② 2~3순위 분야를 부업·소규모 프로젝트로 먼저 시험한다.",
      "③ 보완 오행 " + OH_NAME[le] + " — 관련 색·음식·장소를 일상에 더한다.",
      "④ 수입·경력 기록을 월별로 남겨 강점과 약점을 스스로 점검한다.",
      "⑤ 3개월마다 '지금 일이 사주 강점과 맞는가'를 점검하고, 안 맞으면 역할을 바꿔 본다."
    ];

    return {
      sections: [
        { key: "cp.sec.career.1", paras: sec1 },
        { key: "cp.sec.career.2", paras: sec2 },
        { key: "cp.sec.career.3", paras: sec3 },
        { key: "cp.sec.career.4", paras: sec4 },
        { key: "cp.sec.career.5", paras: sec5 }
      ],
      greetings: GREETINGS,
      shareCard: {
        aLine: na + " · 일간 " + P.day.hanja + "(" + OH_NAME[P.ilganOH] + ") · 일주 " + P.day.ganji,
        bLine: "1순위 추천 분야 · " + top[0].ko + " (매칭 " + top[0].score + "%)",
        score: an.score
      }
    };
  }

  function buildReport(an) {
    var mode = an.mode || "couple";
    if (mode === "career") return buildCareerReport(an);
    if (mode === "business") return buildBusinessReport(an);
    if (mode === "work") return buildWorkReport(an);
    if (mode === "family") return buildFamilyReport(an);
    if (mode === "friend") return buildFriendReport(an);
    return buildCoupleReport(an);
  }

  var ENGINE = {
    STEMS_KO: STEMS_KO, STEMS_HANJA: STEMS_HANJA,
    BRANCHES_KO: BRANCHES_KO, BRANCHES_HANJA: BRANCHES_HANJA,
    ANIMALS_KO: ANIMALS_KO, STEM_OH: STEM_OH, BRANCH_OH: BRANCH_OH, OH_KEYS: OH_KEYS,
    OH_NAME: OH_NAME, GREETINGS: GREETINGS, OH_LUCK: OH_LUCK,
    TERMS: TERMS, MODES: MODES, MODE_WEIGHTS: MODE_WEIGHTS, JOBS: JOBS, ROLE_SHORT: ROLE_SHORT,
    mod: mod, pad2: pad2,
    gregToJDN: gregToJDN, jdnToGreg: jdnToGreg, jdToDateTime: jdToDateTime,
    sunLongitude: sunLongitude, solarTermJD: solarTermJD,
    pillarFromIndex: pillarFromIndex, dayIndexFromJDN: dayIndexFromJDN, dayPillar: dayPillar,
    lunarToJDN: lunarToJDN, lunarToSolar: lunarToSolar, solarToLunar: solarToLunar,
    lunarLeapMonth: lunarLeapMonth, lunarMonthDays: lunarMonthDays,
    parseDateStr: parseDateStr, computePillars: computePillars, computePerson: computePerson,
    branchRels: branchRels, pickBranchRel: pickBranchRel, stemRel: stemRel, ohRel: ohRel,
    analyze: analyze, analyzeCareer: analyzeCareer, careerProfile: careerProfile, tenGod: tenGod,
    buildReport: buildReport, buildInsight: buildInsight,
    greetLine: function (g) { return g.flag + " " + g.text + " (" + g.name + ")"; }
  };

  root.GCC_COMPAT_ENGINE = ENGINE;
  if (typeof module !== "undefined" && module.exports) module.exports = ENGINE;
})(typeof window !== "undefined" ? window : globalThis);
