/* 2027 신년운세 · 사주팔자 페이지 UI 로직 (saju.html)
 *  계산: saju-engine.js / 해설: saju-content.js / 라벨: saju-i18n.js
 */
(function () {
  'use strict';

  var E = window.SajuEngine;
  var C = window.SAJU_CONTENT;
  var I18N = window.SAJU_I18N;
  var LANGS = ['ko', 'en', 'vi', 'zh', 'ja', 'th'];
  var LANG_LABEL = { ko: 'KO', en: 'EN', vi: 'VI', zh: 'ZH', ja: 'JA', th: 'TH' };
  var ANIMALS_KO = E.BRANCH_ANIMAL;
  var ANIMALS_HANJA = E.BRANCH_ANIMAL_HANJA;

  /* ───────────────────────── 결제 설정 (1줄 교체 구조) ─────────────────────────
   * compatibility.html 과 같은 방식: 외부 결제 페이지 URL을 paymentLinkUrl 에 붙이면
   * 곧바로 그 페이지로 연결됩니다. 결제 승인 확인(서버 검증)이 붙기 전까지는
   * 어떤 경우에도 자동으로 잠금을 풀지 않습니다(가짜 결제 성공 처리 금지).
   *   · 사업자: 긍정의 뉴스(513-17-76440) — 2026-12-29 명의 통일
   *   · 현재: 카드결제 오픈 준비 중(페이앱 심사 진행 중) · 결제 링크 없음
   *          → 우선 이용: 무료 맛보기 / 무통장 입금 NH농협 351-0443-7851-53 (예금주: 조영덕) 5,000원
   *   · 추후: PG 승인 후 paymentLinkUrl 한 줄만 교체
   */
  var PAYMENT_CONFIG = {
    productName: '글로벌 인연 · 2027 정미년 신년운세·사주팔자 상세 리포트',
    priceKRW: 5000,
    currency: 'KRW',
    provider: '',                       // 미연결(카드결제 오픈 준비 중 · 페이앱 심사 진행 중) → 승인 후 'payapp' | 'toss-payments' | 'portone'
    paymentLinkUrl: '',                 // ← 카드결제 승인 후 결제 페이지 URL (빈 값이면 무통장 입금 안내 모달만 표시)
    bankAccount: { bank: 'NH농협', number: '351-0443-7851-53', holder: '조영덕' },
    successReturnUrl: '',               // 비우면 현재 페이지(https://culture.dangttuk.kr/saju.html)로 복귀
    failReturnUrl: '',
    verifyUrl: '',                      // ← 결제 검증 엔드포인트(추후): GET ?orderId=...&amount=5000 → {ok:true}
    orderIdPrefix: 'GCC-SJ-',
    paidParam: 'saju_paid',             // 결제 후 복귀 시 붙을 파라미터(예정)
    orderParam: 'order_id',
    verified: false,                    // 서버 결제 검증 연동 완료 시에만 true
    verify: null,                       // function(orderId) → Promise<boolean>
    supportPhone: '054-443-6655',
    supportEmail: 'rmdwjddmlsbtm@gmail.com'
  };
  window.SAJU_PAYMENT_CONFIG = PAYMENT_CONFIG;

  var state = { lang: 'ko', result: null, input: null, unlocked: false };
  var $ = function (id) { return document.getElementById(id); };
  function t(key) {
    var d = I18N[state.lang] || I18N.ko;
    return (d && d[key] != null) ? d[key] : (I18N.ko[key] || key);
  }

  /* ───────────── i18n ───────────── */
  function applyLang(lang) {
    if (LANGS.indexOf(lang) < 0) lang = 'ko';
    state.lang = lang;
    var d = I18N[lang] || I18N.ko;
    document.documentElement.lang = d['html.lang'] || lang;
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute('data-i18n');
      if (d[k] != null) nodes[i].textContent = d[k];
    }
    var phs = document.querySelectorAll('[data-i18n-placeholder]');
    for (var j = 0; j < phs.length; j++) {
      var pk = phs[j].getAttribute('data-i18n-placeholder');
      if (d[pk] != null) phs[j].setAttribute('placeholder', d[pk]);
    }
    // 시진 옵션 라벨
    var ts = $('timeSel');
    if (ts) {
      for (var oi = 0; oi < ts.options.length; oi++) {
        var ov = ts.options[oi].value;
        var key = ov === '' ? 'form.timeUnknown' : ('form.time' + ov);
        if (d[key] != null) ts.options[oi].textContent = d[key];
      }
    }
    // 언어 버튼
    var sw = $('langSwitch');
    if (sw) {
      var btns = sw.querySelectorAll('button');
      for (var b = 0; b < btns.length; b++) btns[b].setAttribute('aria-pressed', String(btns[b].getAttribute('data-lang') === lang));
    }
    try { localStorage.setItem('saju_lang_v1', lang); } catch (e) {}
    if (state.result) reRender();
  }

  /* ───────────── 초기화: 언어 버튼, 연·월·일 셀렉트 ───────────── */
  function initLangSwitch() {
    var sw = $('langSwitch');
    LANGS.forEach(function (l) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('data-lang', l); b.textContent = LANG_LABEL[l];
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { applyLang(l); });
      sw.appendChild(b);
    });
  }

  function lunarLeapOf(year) {
    var L = window.SAJU_LUNAR_DATA;
    if (!L || year < L.startYear || year > L.endYear) return 0;
    var row = L.rows[year - L.startYear];
    return parseInt(row.slice(8, 10), 10);
  }
  function lunarDaysOf(year, month, isLeap) {
    var L = window.SAJU_LUNAR_DATA;
    if (!L || year < L.startYear || year > L.endYear) return 30;
    var row = L.rows[year - L.startYear];
    var mask = parseInt(row.slice(10, 13), 16);
    var leapBig = parseInt(row.slice(13, 14), 10);
    if (isLeap) return leapBig ? 30 : 29;
    return ((mask >> (month - 1)) & 1) ? 30 : 29;
  }
  function daysInSolar(y, m) {
    if (m === 2) return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28;
    return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  }
  function curCalendar() {
    var r = document.querySelector('input[name="calendar"]:checked');
    return r ? r.value : 'solar';
  }

  function initDateSelects() {
    var ys = $('yearSel'), ms = $('monthSel'), ds = $('daySel');
    var curY = new Date().getFullYear();
    for (var y = 1900; y <= 2100; y++) ys.add(new Option(y + '년', String(y)));
    for (var m = 1; m <= 12; m++) ms.add(new Option(m + '월', String(m)));
    ys.value = '1990'; ms.value = '1';
    refreshDays();
    ys.addEventListener('change', refreshDays);
    ms.addEventListener('change', refreshDays);
  }
  function refreshDays() {
    var ys = $('yearSel'), ms = $('monthSel'), ds = $('daySel');
    var cal = curCalendar();
    var y = parseInt(ys.value, 10), m = parseInt(ms.value, 10);
    var prev = parseInt(ds.value, 10) || 1;
    // 윤달 표시: 음력이고 그 해 윤달이 이 달이면 활성화
    var leapWrap = $('leapWrap'), leapChk = $('leapChk'), leapNote = $('leapNote');
    var leapMonth = cal === 'lunar' ? lunarLeapOf(y) : 0;
    if (cal === 'lunar' && y >= 1900 && y <= 2050 && leapMonth > 0) {
      leapWrap.classList.add('is-show');
      var canLeap = leapMonth === m;
      leapChk.disabled = !canLeap;
      if (!canLeap) leapChk.checked = false;
      leapNote.textContent = '(이 해 윤' + leapMonth + '월' + (canLeap ? ' — 이 달)' : ')');
    } else {
      leapWrap.classList.remove('is-show');
      leapChk.checked = false;
      leapChk.disabled = true;
      leapNote.textContent = '';
    }
    // 일 수
    var isLeap = cal === 'lunar' && leapChk.checked;
    var dim;
    if (cal === 'lunar') {
      if (y >= 1900 && y <= 2050) dim = lunarDaysOf(y, m, isLeap);
      else dim = 30;
    } else dim = daysInSolar(y, m);
    ds.innerHTML = '';
    for (var d = 1; d <= dim; d++) ds.add(new Option(d + '일', String(d)));
    ds.value = String(Math.min(prev, dim));
  }

  function initTimeSelect() {
    var ts = $('timeSel');
    ts.add(new Option('모름', ''));
    for (var b = 0; b < 12; b++) ts.add(new Option('시진 ' + b, String(b)));
    ts.value = '';
    ts.addEventListener('change', function () {
      var ex = $('exactTime');
      if (ts.value !== '' && !ex.value) {
        // 시진만 고른 경우: 子時는 00:30(조자시), 나머지는 그 시진의 가운데 시각
        var b = parseInt(ts.value, 10);
        var hh = b === 0 ? 0 : b * 2, mm = b === 0 ? 30 : 0;
        ex.value = pad2(hh) + ':' + pad2(mm);
      }
      if (ts.value === '') ex.value = '';
    });
    $('exactTime').addEventListener('input', function () {
      var v = this.value;
      if (!v) return;
      var hh = parseInt(v.split(':')[0], 10);
      var b = Math.floor((hh + 1) / 2) % 12;
      ts.value = String(b);
    });
  }

  function initCalendarRadios() {
    var rs = document.querySelectorAll('input[name="calendar"]');
    for (var i = 0; i < rs.length; i++) rs[i].addEventListener('change', refreshDays);
    $('leapChk').addEventListener('change', refreshDays);
  }

  /* ───────────── 계산 ───────────── */
  function readForm() {
    var cal = curCalendar();
    var g = document.querySelector('input[name="gender"]:checked');
    var y = parseInt($('yearSel').value, 10), m = parseInt($('monthSel').value, 10), d = parseInt($('daySel').value, 10);
    var ts = $('timeSel').value;
    var ex = $('exactTime').value;
    var timeKnown = !!(ts !== '' || ex);
    var hour = 0, minute = 0;
    if (ex) {
      var parts = ex.split(':');
      hour = parseInt(parts[0], 10); minute = parseInt(parts[1], 10) || 0;
    } else if (ts !== '') {
      var b = parseInt(ts, 10);
      hour = b === 0 ? 0 : b * 2; minute = b === 0 ? 30 : 0;
    }
    return {
      name: ($('nameInput').value || '').trim().slice(0, 30),
      gender: g ? g.value : 'M',
      calendar: cal,
      year: y, month: m, day: d,
      leap: cal === 'lunar' && $('leapChk').checked,
      timeKnown: timeKnown,
      hour: hour, minute: minute,
      tstAdjust: timeKnown && $('tstChk').checked
    };
  }

  function showFormError(msg) {
    var box = $('formError');
    if (!msg) { box.hidden = true; box.textContent = ''; return; }
    box.hidden = false; box.textContent = msg;
  }

  function errorMessage(code) {
    if (code === 'lunar_range') return t('form.lunarRange');
    if (code === 'solar_range') return t('form.solarRange');
    if (code === 'no_leap_month') return t('form.noLeap');
    if (code === 'invalid_day' || code === 'invalid_date') return t('form.invalidDate');
    return t('form.invalidDate');
  }

  function submitForm(e) {
    if (e) e.preventDefault();
    var input = readForm();
    var r = E.compute(input);
    if (!r.ok) { showFormError(errorMessage(r.error)); return; }
    showFormError('');
    state.input = input; state.result = r;
    try { localStorage.setItem('saju_last_input_v1', JSON.stringify(input)); } catch (err) {}
    $('result').hidden = false;
    reRender();
    syncUrl(input);
    try { $('result').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err2) { $('result').scrollIntoView(); }
  }

  function syncUrl(input) {
    if (!window.history || !window.history.replaceState) return;
    var p = new URLSearchParams();
    p.set('b', input.year + '-' + pad2(input.month) + '-' + pad2(input.day));
    if (input.calendar === 'lunar') { p.set('cal', 'lunar'); if (input.leap) p.set('leap', '1'); }
    if (input.gender === 'F') p.set('g', 'F');
    if (input.timeKnown) p.set('t', pad2(input.hour) + ':' + pad2(input.minute));
    if (input.tstAdjust) p.set('tst', '1');
    if (input.name) p.set('n', input.name);
    try {
      window.history.replaceState(null, '', location.pathname + '?' + p.toString() + location.hash);
    } catch (err) {}
  }

  function applyQueryParams() {
    var p = new URLSearchParams(location.search);
    var b = p.get('b');
    if (!b) return false;
    var mt = b.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!mt) return false;
    if (p.get('n')) $('nameInput').value = p.get('n');
    if (p.get('g') === 'F') document.querySelector('input[name="gender"][value="F"]').checked = true;
    if (p.get('cal') === 'lunar') document.querySelector('input[name="calendar"][value="lunar"]').checked = true;
    $('yearSel').value = String(parseInt(mt[1], 10));
    $('monthSel').value = String(parseInt(mt[2], 10));
    refreshDays();
    $('daySel').value = String(parseInt(mt[3], 10));
    if (p.get('leap') === '1') { $('leapChk').checked = true; refreshDays(); }
    if (p.get('t')) {
      $('exactTime').value = p.get('t');
      $('exactTime').dispatchEvent(new Event('input'));
    }
    if (p.get('tst') === '1') $('tstChk').checked = true;
    return true;
  }

  /* ───────────── 렌더링 ───────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function stars(n) { n = Math.max(0, Math.min(5, n || 0)); return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }
  function fmtJie(s) { // "02041046" → "2월 4일 10:46"
    if (!s || s.length < 8) return '';
    return parseInt(s.slice(0, 2), 10) + '월 ' + parseInt(s.slice(2, 4), 10) + '일 ' + s.slice(4, 6) + ':' + s.slice(6, 8);
  }

  function reRender() {
    var r = state.result;
    if (!r) return;
    renderChart(r);
    renderElements(r);
    renderTenGods(r);
    renderSewoon(r);
    renderFortune(r);
    renderMonthly(r);
    renderDaeun(r);
    renderStrength(r);
    renderLucky(r);
    $('copyArea').value = buildText(r);
    $('lockWrap').classList.toggle('is-locked', !state.unlocked);
  }

  function renderChart(r) {
    var nm = r.name ? (r.name + ' 님') : ((r.gender === 'M' ? '남성' : '여성') + ' 사주');
    $('chartName').textContent = nm;
    $('chartBirth').textContent = r.birthText;

    var cols = [
      { key: 'year', label: t('res.year') },
      { key: 'month', label: t('res.month') },
      { key: 'day', label: t('res.day') }
    ];
    if (r.pillars.hour) cols.push({ key: 'hour', label: t('res.hour') });
    var host = $('pillars');
    host.className = 'pillars' + (cols.length === 3 ? ' cols-3' : '');
    var html = '';
    cols.forEach(function (c) {
      var p = r.pillars[c.key];
      var hidden = p.hidden.map(function (h) { return '<span class="el-' + h.elem + '">' + h.hanja + '</span>' + h.tenGod; }).join(' · ');
      html += '<div class="pillar' + (c.key === 'day' ? ' is-day' : '') + '">'
        + '<div class="pillar-head">' + esc(c.label) + '</div>'
        + '<div class="pillar-cell' + (c.key === 'day' ? ' day-master' : '') + '">'
        + '<div class="tg">' + esc(p.tenGodStem) + '</div>'
        + '<div class="ch el-' + p.stemElem + '">' + p.stemHanja + '</div>'
        + '<div class="ko">' + p.stemKo + ' · ' + E.ELEM_KO[p.stemElem] + '</div>'
        + '</div>'
        + '<div class="pillar-cell">'
        + '<div class="tg">' + esc(p.tenGodBranch) + '</div>'
        + '<div class="ch el-' + p.branchElem + '">' + p.branchHanja + '</div>'
        + '<div class="ko">' + p.branchKo + ' · ' + E.ELEM_KO[p.branchElem] + '</div>'
        + '</div>'
        + '<div class="pillar-hidden"><b>' + esc(t('res.hidden')) + '</b><br>' + hidden + '</div>'
        + '</div>';
    });
    host.innerHTML = html;

    var dm = r.dayMaster;
    var yb = r.pillars.year.branch;
    var chips = [
      '<span class="meta-chip"><b>일간(日干)</b> <span class="el-' + dm.element + '">' + dm.hanja + dm.elemHanja + '</span> · ' + dm.yinYang + '</span>',
      '<span class="meta-chip"><b>띠</b> ' + ANIMALS_KO[yb] + '띠 (' + ANIMALS_HANJA[yb] + '·' + E.BRANCHES[yb] + ')</span>',
      '<span class="meta-chip"><b>' + esc(t('res.jie')) + '</b> ' + r.pillars.month.jieName + ' ' + fmtJie(r.pillars.month.jieTime) + '</span>'
    ];
    if (!r.timeKnown) chips.push('<span class="meta-chip"><b>시주</b> 시각 모름 → 3주 6자</span>');
    $('chartMeta').innerHTML = chips.join('');
  }

  function renderElements(r) {
    var html = '';
    for (var e = 0; e < 5; e++) {
      var cnt = r.elements.counts[e], pct = r.elements.pct[e];
      var tr = C.ELEMENT_TRAIT[e];
      html += '<div class="elem-row">'
        + '<div class="elem-name"><span class="h el-' + e + '">' + E.ELEM_HANJA[e] + '</span><span class="k">' + E.ELEM_KO[e] + '</span></div>'
        + '<div class="elem-bar-wrap"><div class="elem-bar-track"><div class="elem-bar-fill fill-' + e + '" style="width:' + Math.max(pct, cnt ? 4 : 0) + '%"></div></div></div>'
        + '<div class="elem-count">' + cnt + '개 · ' + pct + '%</div>'
        + '<div class="trait">' + tr.trait + '</div>'
        + '</div>';
    }
    $('elemRows').innerHTML = html;
  }

  function renderTenGods(r) {
    var chips = '', list = '';
    E.TEN_GODS.forEach(function (g) {
      var n = r.tenGodCounts[g] || 0;
      chips += '<span class="tg-chip' + (n ? '' : ' is-zero') + '">' + g + ' <span class="n">' + n + '</span></span>';
      if (n > 0) list += '<li><b>' + g + '</b><span>' + esc(C.TEN_GOD_MEANING[g]) + '</span></li>';
    });
    $('tgChips').innerHTML = chips;
    $('tgList').innerHTML = list;
  }

  function renderSewoon(r) {
    var y27 = C.Y2027[r.dayMaster.hanja];
    $('summaryText').textContent = y27.summary;
    $('scoreRow').innerHTML =
      '<span class="meta-chip" style="background:rgba(255,255,255,.1);border-color:rgba(232,198,90,.4);color:#f6efdd"><b>2027 세운</b> ' + r.sewoon.ganji + ' · ' + r.sewoon.tenGodStem + '/' + r.sewoon.tenGodBranch + '</span>'
      + '<span class="meta-chip" style="background:rgba(255,255,255,.1);border-color:rgba(232,198,90,.4);color:#f6efdd"><b>총운</b> <span class="stars">' + stars(y27.scores.total) + '</span></span>';
  }

  function renderFortune(r) {
    var y27 = C.Y2027[r.dayMaster.hanja];
    var defs = [['general', 'general'], ['wealth', 'wealth'], ['career', 'career'], ['health', 'health'], ['love', 'love']];
    var html = '';
    defs.forEach(function (d) {
      html += '<div class="fortune-card"><h4>' + C.CATEGORY_LABEL[d[0]] + ' <span class="ft-stars">' + stars(y27.scores[d[1]]) + '</span></h4><p>' + esc(y27[d[0]]) + '</p></div>';
    });
    $('fortuneGrid').innerHTML = html;
  }

  function renderMonthly(r) {
    var html = '';
    r.monthly.forEach(function (m) {
      var tpl = C.MONTH_TEMPLATE[m.tenGodStem];
      html += '<div class="month-card">'
        + '<div class="mc-head"><span class="mc-m">' + m.month + '월 <span class="mc-tg">· ' + m.jie + ' ' + m.start.slice(5).replace('-', '/') + '~' + m.end.slice(5).replace('-', '/') + '</span></span>'
        + '<span class="mc-gz"><span class="el-' + E.STEM_ELEM[m.stem] + '">' + m.hanja[0] + '</span><span class="el-' + m.branchElem + '">' + m.hanja[1] + '</span></span></div>'
        + '<div class="mc-tg">' + m.tenGodStem + ' · ' + m.tenGodBranch + ' &nbsp;<span class="ft-stars">' + stars(tpl.stars) + '</span></div>'
        + '<p>' + esc(tpl.text) + '</p>'
        + '</div>';
    });
    $('monthGrid').innerHTML = html;
  }

  function renderDaeun(r) {
    var d = r.daeun;
    var html = '<div class="daeun-info">'
      + '<span class="meta-chip"><b>' + esc(t('res.daeunStart')) + '</b> ' + d.ageText + '</span>'
      + '<span class="meta-chip"><b>' + esc(t('res.daeunDir')) + '</b> ' + d.direction + ' (' + (d.forward ? '양남음녀 순행' : '음남양녀 역행') + ')</span>'
      + '<span class="meta-chip"><b>기준 절기</b> ' + d.refJie.name + ' ' + d.refJie.month + '/' + d.refJie.day + ' ' + pad2(d.refJie.hour) + ':' + pad2(d.refJie.minute) + ' · ' + d.daysDiff + '일 ÷ 3</span>'
      + '</div><div class="daeun-list">';
    d.list.forEach(function (x) {
      html += '<div class="daeun-item"><div class="du-gz"><span class="el-' + E.STEM_ELEM[x.stem] + '">' + x.ganji[0] + '</span><span class="el-' + E.BRANCH_ELEM[x.branch] + '">' + x.ganji[1] + '</span></div>'
        + '<div class="du-tg">' + x.tenGod + '</div>'
        + '<div class="du-age">' + x.startAge + '~' + x.endAge + '세</div></div>';
    });
    html += '</div><p class="hint" style="margin-top:8px">대운은 월주에서 출발해 ' + (d.forward ? '순행' : '역행') + '으로 10년씩 진행하며, 대운수는 출생~' + (d.forward ? '다음' : '직전') + ' 절기까지의 일수 ÷ 3(3일=1년)으로 계산했습니다' + (r.timeKnown ? '' : ' (시각 모름: 정오 기준이라 ±0.25일 차이가 있을 수 있음)') + '.</p>';
    $('daeunBox').innerHTML = html;
  }

  function renderStrength(r) {
    var s = C.STRENGTH_TEXT[r.strength.label];
    var pct = r.strength.ratio;
    $('strengthBox').innerHTML =
      '<div class="note-box"><b>' + s.title + '</b> <span style="color:var(--muted);font-weight:600">— 일간 지지율 ' + pct + '% (월령 가중)</span><br>' + esc(s.text)
      + '<div style="margin-top:8px;height:12px;border-radius:999px;background:#efe9d9;overflow:hidden"><div style="height:100%;width:' + Math.min(100, pct) + '%;background:linear-gradient(90deg,#1b3167,#c9a227)"></div></div>'
      + '<div style="margin-top:8px"><b>한마디</b> ' + esc(s.tip) + '</div>'
      + '<div style="margin-top:6px;font-size:12px;color:var(--muted)">※ 신강·신약은 일간 오행과 같은 편(비겁·인성)의 힘을 천간 1·지지 2·월령 3 가중치로 합산한 간략 지표입니다. 학파마다 견해가 다를 수 있습니다.</div>'
      + '</div>';
  }

  function renderLucky(r) {
    var l = r.lucky;
    var why;
    if (r.strength.label === '신강') why = '일간의 기운이 강하므로 이를 덜어내는 ' + l.ko + ' 오행 중 부족한 기운을 보충합니다.';
    else if (r.strength.label === '신약') why = '일간의 기운이 약하므로 이를 도와주는 ' + l.ko + ' 오행 중 부족한 기운을 보충합니다.';
    else why = '균형이 잡힌 편이므로 가장 부족한 ' + l.ko + ' 오행을 보충합니다.';
    $('luckyBox').innerHTML =
      '<div class="note-box"><b>보완 오행: ' + l.hanja + ' ' + l.ko + '</b> — ' + why + '</div>'
      + '<div class="lucky-grid">'
      + '<div class="lucky-item"><div class="lk-t">행운의 색</div><div class="lk-v"><span class="swatch" style="background:' + l.colorHex + '"></span>' + l.color + '</div></div>'
      + '<div class="lucky-item"><div class="lk-t">행운의 방위</div><div class="lk-v">' + l.direction + '</div></div>'
      + '<div class="lucky-item"><div class="lk-t">행운의 숫자</div><div class="lk-v">' + l.numbers + '</div></div>'
      + '<div class="lucky-item"><div class="lk-t">도움이 되는 음식</div><div class="lk-v" style="font-size:13px">' + l.foods + '</div></div>'
      + '</div>';
  }

  /* ───────────── 결과 텍스트 ───────────── */
  function buildText(r) {
    var y27 = C.Y2027[r.dayMaster.hanja];
    var L = [];
    L.push('🔮 2027 정미년(丁未年) 신년운세 · 사주팔자');
    L.push((r.name ? r.name + ' 님 — ' : '') + r.birthText);
    L.push('');
    L.push('【사주 원국】');
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = r.pillars[k];
      if (!p) return;
      var lbl = { year: '년주', month: '월주', day: '일주', hour: '시주' }[k];
      L.push('· ' + lbl + ' ' + p.hanja + ' (천간 ' + p.stemHanja + '(' + p.tenGodStem + ') / 지지 ' + p.branchHanja + '(' + p.tenGodBranch + ') · 지장간 ' + p.hidden.map(function (h) { return h.hanja + h.tenGod; }).join(' ') + ')');
    });
    L.push('· 일간: ' + r.dayMaster.hanja + r.dayMaster.elemHanja + ' · ' + r.dayMaster.yinYang);
    L.push('· 월주 절입: ' + r.pillars.month.jieName + ' ' + fmtJie(r.pillars.month.jieTime));
    L.push('');
    L.push('【오행 분포】 ' + E.ELEM_HANJA.map(function (h, i) { return h + ' ' + r.elements.counts[i] + '개(' + r.elements.pct[i] + '%)'; }).join(' / '));
    L.push('【십신 요약】 ' + E.TEN_GODS.filter(function (g) { return r.tenGodCounts[g] > 0; }).map(function (g) { return g + ' ' + r.tenGodCounts[g]; }).join(' · '));
    L.push('');
    L.push('【2027 정미년 총평】');
    L.push('· 세운 ' + r.sewoon.ganji + ' — ' + r.sewoon.tenGodStem + '/' + r.sewoon.tenGodBranch);
    L.push('· ' + y27.summary);
    L.push('');
    L.push('【2027년 상세 운세】');
    L.push('· 총운: ' + y27.general);
    L.push('· 재물운: ' + y27.wealth);
    L.push('· 직업·사업운: ' + y27.career);
    L.push('· 건강운: ' + y27.health);
    L.push('· 인연·가족운: ' + y27.love);
    L.push('');
    L.push('【2027년 1~12월 월운 (절기 월주 기준)】');
    r.monthly.forEach(function (m) {
      var tpl = C.MONTH_TEMPLATE[m.tenGodStem];
      L.push('· ' + m.month + '월 ' + m.hanja + ' (' + m.jie + ' ' + m.start + '~' + m.end + ') ' + m.tenGodStem + ' — ' + tpl.text);
    });
    L.push('');
    L.push('【대운】 ' + r.daeun.direction + ' · 대운수 ' + r.daeun.ageText);
    L.push(r.daeun.list.map(function (x) { return x.startAge + '세 ' + x.ganji + '(' + x.tenGod + ')'; }).join(' → '));
    L.push('【신강·신약】 ' + C.STRENGTH_TEXT[r.strength.label].title + ' — ' + C.STRENGTH_TEXT[r.strength.label].text);
    L.push('【보완 오행】 ' + r.lucky.hanja + ' ' + r.lucky.ko + ' · 색 ' + r.lucky.color + ' · 방위 ' + r.lucky.direction + ' · 숫자 ' + r.lucky.numbers + ' · 음식 ' + r.lucky.foods);
    L.push('');
    L.push('※ 전통 만세력·명리학(24절기·60갑자·오행·십신) 계산식을 바탕으로 한 문화·재미 참고용 콘텐츠입니다. 의학적·재무적·법적 판단의 근거가 될 수 없습니다.');
    L.push('https://culture.dangttuk.kr/saju.html');
    return L.join('\n');
  }

  /* ───────────── 결과 이미지 (canvas) ───────────── */
  function drawShareCanvas(r) {
    var W = 1080, H = 1620;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    if (!ctx) return null;
    var FONT = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif';
    var SERIF = '"Noto Serif KR","Batang","Nanum Myeongjo",serif';
    var ELC = ['#237a4b', '#c8452c', '#a97612', '#7b8494', '#1f4f91'];

    // 배경
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0b1530'); g.addColorStop(0.55, '#142a5c'); g.addColorStop(1, '#1b3167');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 골드 원 장식
    var rg = ctx.createRadialGradient(W - 120, 90, 10, W - 120, 90, 420);
    rg.addColorStop(0, 'rgba(232,198,90,.34)'); rg.addColorStop(1, 'rgba(232,198,90,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, 600);

    ctx.textBaseline = 'middle';
    // 상단
    ctx.fillStyle = '#e8c65a'; ctx.font = '700 34px ' + FONT; ctx.textAlign = 'left';
    ctx.fillText('2027 丁未年 · 신년운세', 70, 92);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 78px ' + FONT;
    ctx.fillText('사주팔자', 70, 180);
    ctx.fillStyle = '#dfe6f5'; ctx.font = '600 32px ' + FONT;
    ctx.fillText((r.name ? r.name + ' 님 · ' : '') + r.birthText, 70, 250);

    // 원국 카드
    var top = 320;
    ctx.fillStyle = 'rgba(255,253,248,.97)';
    roundRect(ctx, 60, top, W - 120, 470, 30); ctx.fill();
    var cols = ['year', 'month', 'day'];
    if (r.pillars.hour) cols.push('hour');
    var labels = { year: '년주', month: '월주', day: '일주', hour: '시주' };
    var cw = (W - 120 - 60) / cols.length;
    cols.forEach(function (k, i) {
      var p = r.pillars[k];
      var cx = 60 + 30 + cw * i + cw / 2;
      var x0 = 60 + 30 + cw * i;
      if (i > 0) { ctx.strokeStyle = '#e6dcc6'; ctx.beginPath(); ctx.moveTo(x0, top + 30); ctx.lineTo(x0, top + 440); ctx.stroke(); }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#12224a'; ctx.font = '800 28px ' + FONT;
      ctx.fillText(labels[k], cx, top + 54);
      ctx.fillStyle = '#6d6a63'; ctx.font = '800 24px ' + FONT;
      ctx.fillText(p.tenGodStem, cx, top + 108);
      ctx.fillStyle = ELC[p.stemElem]; ctx.font = '900 92px ' + SERIF;
      ctx.fillText(p.stemHanja, cx, top + 175);
      ctx.fillStyle = '#6d6a63'; ctx.font = '800 24px ' + FONT;
      ctx.fillText(p.tenGodBranch, cx, top + 245);
      ctx.fillStyle = ELC[p.branchElem]; ctx.font = '900 92px ' + SERIF;
      ctx.fillText(p.branchHanja, cx, top + 312);
      ctx.fillStyle = '#8a8474'; ctx.font = '600 21px ' + FONT;
      ctx.fillText(p.hidden.map(function (h) { return h.hanja; }).join(' '), cx, top + 390);
      ctx.fillStyle = '#a39b88'; ctx.font = '600 18px ' + FONT;
      ctx.fillText(p.hidden.map(function (h) { return h.tenGod; }).join(' ').slice(0, 22), cx, top + 420);
    });

    // 오행 분포
    var ey = top + 500;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8c65a'; ctx.font = '800 30px ' + FONT;
    ctx.fillText('오행 분포', 70, ey);
    for (var e = 0; e < 5; e++) {
      var yy = ey + 44 + e * 52;
      ctx.fillStyle = '#f6efdd'; ctx.font = '900 34px ' + SERIF;
      ctx.fillText(E.ELEM_HANJA[e], 76, yy);
      ctx.fillStyle = ELC[e];
      roundRect(ctx, 140, yy - 14, (W - 360) * Math.max(r.elements.pct[e], r.elements.counts[e] ? 4 : 0) / 100, 26, 13); ctx.fill();
      ctx.fillStyle = '#cfd8ee'; ctx.font = '700 26px ' + FONT;
      ctx.fillText(r.elements.counts[e] + '개 ' + r.elements.pct[e] + '%', W - 200, yy);
    }

    // 2027 총평
    var sy = ey + 44 + 5 * 52 + 26;
    ctx.fillStyle = 'rgba(232,198,90,.16)';
    roundRect(ctx, 60, sy, W - 120, 260, 26); ctx.fill();
    ctx.strokeStyle = 'rgba(232,198,90,.6)'; ctx.lineWidth = 2; roundRect(ctx, 60, sy, W - 120, 260, 26); ctx.stroke();
    ctx.fillStyle = '#e8c65a'; ctx.font = '800 28px ' + FONT;
    ctx.fillText('2027 정미년 한 줄 총평 · ' + r.sewoon.ganji + ' (' + r.sewoon.tenGodStem + '/' + r.sewoon.tenGodBranch + ')', 90, sy + 48);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 34px ' + FONT;
    wrapText(ctx, C.Y2027[r.dayMaster.hanja].summary, 90, sy + 100, W - 180, 46);

    // 하단
    ctx.fillStyle = '#e8c65a'; ctx.font = '800 30px ' + FONT;
    ctx.fillText('🔮 전체 리포트(2027 상세운·월운·대운·행운가이드) 5,000원', 70, H - 130);
    ctx.fillStyle = '#cfd8ee'; ctx.font = '600 28px ' + FONT;
    ctx.fillText('culture.dangttuk.kr/saju.html', 70, H - 76);
    ctx.fillStyle = '#8e9bbd'; ctx.font = '500 20px ' + FONT;
    ctx.fillText('※ 전통 만세력·명리학 계산식 기반 문화·재미 참고용. 의학적·재무적·법적 판단의 근거가 아닙니다.', 70, H - 30);
    return cv;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrapText(ctx, text, x, y, maxW, lh) {
    var line = '', yy = y;
    for (var i = 0; i < text.length; i++) {
      var test = line + text[i];
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = text[i]; yy += lh; }
      else line = test;
    }
    if (line) ctx.fillText(line, x, yy);
  }

  function saveImage() {
    var r = state.result; if (!r) return;
    var cv = drawShareCanvas(r);
    if (!cv) { toast(t('share.error')); return; }
    var a = document.createElement('a');
    a.download = 'saju-2027-' + (r.solar.y + pad2(r.solar.m) + pad2(r.solar.d)) + '.png';
    try {
      a.href = cv.toDataURL('image/png');
      document.body.appendChild(a); a.click(); a.remove();
      toast('🖼️ 이미지를 저장했습니다.');
    } catch (e) { toast(t('share.error')); }
  }

  /* ───────────── 복사·토스트 ───────────── */
  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg; el.classList.add('is-show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2200);
  }
  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = $('copyArea');
    ta.value = text; ta.select(); ta.setSelectionRange(0, 99999);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    return ok;
  }

  function shareUrl() {
    if (!state.input) return location.href;
    var p = new URLSearchParams();
    p.set('b', state.input.year + '-' + pad2(state.input.month) + '-' + pad2(state.input.day));
    if (state.input.calendar === 'lunar') { p.set('cal', 'lunar'); if (state.input.leap) p.set('leap', '1'); }
    if (state.input.gender === 'F') p.set('g', 'F');
    if (state.input.timeKnown) p.set('t', pad2(state.input.hour) + ':' + pad2(state.input.minute));
    if (state.input.tstAdjust) p.set('tst', '1');
    if (state.input.name) p.set('n', state.input.name);
    return location.origin + location.pathname + '?' + p.toString();
  }

  /* ───────────── 결제 ───────────── */
  function openPayModal() { $('payModal').classList.add('is-open'); }
  function closePayModal() { $('payModal').classList.remove('is-open'); }

  function onUnlockClick() {
    // 실제 결제 URL이 연결되어 있으면: 새 탭으로 결제 창을 열고, 안내 모달을 띄운다.
    // (가짜 결제 성공 처리 없음 — 결제해도 이 화면의 잠금은 서버 검증 없이 풀리지 않는다)
    if (PAYMENT_CONFIG.paymentLinkUrl) {
      var w = window.open(PAYMENT_CONFIG.paymentLinkUrl, '_blank', 'noopener');
      var link = $('payOpenLink');
      if (link) link.href = PAYMENT_CONFIG.paymentLinkUrl;
      openPayModal();
      return;
    }
    openPayModal();
  }

  // 결제 완료 후 돌아왔을 때: 서버 검증(verified)이 붙기 전에는 절대 잠금을 풀지 않는다.
  function checkPaymentReturn() {
    var p = new URLSearchParams(location.search);
    if (!p.get(PAYMENT_CONFIG.paidParam)) return;
    if (!PAYMENT_CONFIG.verified || typeof PAYMENT_CONFIG.verify !== 'function') return; // 미검증 상태: 무시
    PAYMENT_CONFIG.verify(p.get(PAYMENT_CONFIG.orderParam)).then(function (ok) {
      if (ok) { state.unlocked = true; $('lockWrap').classList.remove('is-locked'); }
    });
  }

  /* ───────────── PWA ───────────── */
  function initPwa() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
    var deferred = null;
    window.addEventListener('beforeinstallprompt', function (ev) {
      ev.preventDefault(); deferred = ev;
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'pwa-install-btn'; btn.textContent = '📱 홈 화면에 추가';
      btn.style.cssText = 'position:fixed;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:300;padding:12px 16px;border:1px solid rgba(232,198,90,.6);border-radius:999px;background:#12224a;color:#e8c65a;font:800 13px/1.2 inherit;box-shadow:0 12px 24px -12px rgba(11,21,48,.9);cursor:pointer';
      btn.addEventListener('click', function () {
        if (!deferred) return;
        deferred.prompt(); deferred.userChoice.then(function () { deferred = null; btn.remove(); });
      });
      document.body.appendChild(btn);
    });
  }

  /* ───────────── 시작 ───────────── */
  function init() {
    initLangSwitch();
    initDateSelects();
    initTimeSelect();
    initCalendarRadios();

    // 저장된 마지막 입력 복원 (URL 파라미터가 우선)
    var fromQuery = applyQueryParams();
    if (!fromQuery) {
      try {
        var saved = JSON.parse(localStorage.getItem('saju_last_input_v1') || 'null');
        if (saved && saved.year) {
          if (saved.name) $('nameInput').value = saved.name;
          if (saved.gender === 'F') document.querySelector('input[name="gender"][value="F"]').checked = true;
          if (saved.calendar === 'lunar') document.querySelector('input[name="calendar"][value="lunar"]').checked = true;
          $('yearSel').value = String(saved.year);
          $('monthSel').value = String(saved.month);
          refreshDays();
          $('daySel').value = String(saved.day);
          if (saved.calendar === 'lunar' && saved.leap) { $('leapChk').checked = true; refreshDays(); $('daySel').value = String(saved.day); }
          if (saved.timeKnown) {
            $('exactTime').value = pad2(saved.hour) + ':' + pad2(saved.minute);
            $('exactTime').dispatchEvent(new Event('input'));
          }
          $('tstChk').checked = !!saved.tstAdjust;
        }
      } catch (e) {}
    }

    // 언어: 기본은 한국어(KO). 사용자가 언어 버튼으로 고른 값만 저장해 기억한다.
    var savedLang = null;
    try { savedLang = localStorage.getItem('saju_lang_v1'); } catch (e2) {}
    if (!savedLang || LANGS.indexOf(savedLang) < 0) savedLang = 'ko';
    applyLang(savedLang);

    // 폼 이벤트
    $('sajuForm').addEventListener('submit', submitForm);
    $('resetBtn').addEventListener('click', function () {
      setTimeout(function () {
        $('result').hidden = true; state.result = null; state.input = null;
        showFormError('');
        if (window.history && window.history.replaceState) window.history.replaceState(null, '', location.pathname);
      }, 0);
    });

    // 공유 버튼
    $('copyTextBtn').addEventListener('click', function () {
      if (!state.result) return;
      copyToClipboard(buildText(state.result)).then(function (ok) { toast(ok ? t('res.copied') : t('res.copyFail')); });
    });
    $('saveImgBtn').addEventListener('click', saveImage);
    $('shareLinkBtn').addEventListener('click', function () {
      copyToClipboard(shareUrl()).then(function (ok) { toast(ok ? t('res.copied') : t('res.copyFail')); });
    });
    $('againBtn').addEventListener('click', function () {
      try { $('formCard').scrollIntoView({ behavior: 'smooth' }); } catch (e) { $('formCard').scrollIntoView(); }
    });

    // 결제
    $('unlockBtn').addEventListener('click', onUnlockClick);
    document.querySelectorAll('[data-modal-close]').forEach(function (n) { n.addEventListener('click', closePayModal); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closePayModal(); });
    checkPaymentReturn();

    initPwa();

    // URL에 생년월일이 있으면 바로 계산해서 보여준다
    if (fromQuery) submitForm(null);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
