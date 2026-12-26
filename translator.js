/* 글로벌 인연 — 🌐 실시간 통역·번역 자막 도우미 (video.html 전용)
   - 음성 인식: 브라우저 내장 Web Speech API (SpeechRecognition / webkitSpeechRecognition)
   - 번역: MyMemory 무료 공개 API (키 불필요) — 실패·한도 초과 시 원문 유지(가짜 번역문을 만들지 않음)
   - 읽어 주기: window.speechSynthesis (TTS)
   - 음성·기록은 서버에 저장하지 않으며, 페이지를 닫으면 대화 기록은 사라집니다. */
(function () {
  "use strict";

  var LANGS = [
    { code: "ko", locale: "ko-KR", mm: "ko", label: "한국어" },
    { code: "en", locale: "en-US", mm: "en", label: "English" },
    { code: "vi", locale: "vi-VN", mm: "vi", label: "Tiếng Việt" },
    { code: "zh", locale: "zh-CN", mm: "zh-CN", label: "中文" },
    { code: "ja", locale: "ja-JP", mm: "ja", label: "日本語" },
    { code: "th", locale: "th-TH", mm: "th", label: "ไทย" }
  ];
  var MAX_LOG = 20;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  var rec = null;
  var listening = false;
  var log = [];
  var last = null; // { orig, trans, ok, from, to }
  var $ = function (id) { return document.getElementById(id); };

  function t(key) {
    return (window.GCC_I18N && window.GCC_I18N.t(key)) || key;
  }
  function langObj(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === code) return LANGS[i];
    return LANGS[0];
  }
  function decodeEntities(s) {
    return String(s)
      .replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  }
  function setMsg(text, cls) {
    var m = $("trMsg");
    if (!m) return;
    m.className = "form-msg" + (cls ? " " + cls : "");
    m.textContent = text || "";
  }

  /* ── 언어 선택 ── */
  function fillSelect(sel, value) {
    if (!sel) return;
    sel.innerHTML = "";
    LANGS.forEach(function (l) {
      var o = document.createElement("option");
      o.value = l.code;
      o.textContent = l.label;
      sel.appendChild(o);
    });
    sel.value = value;
  }
  function me() { return $("trMe").value; }
  function other() { return $("trOther").value; }

  function savePrefs() {
    try {
      localStorage.setItem("gcc.tr.me", me());
      localStorage.setItem("gcc.tr.other", other());
    } catch (e) {}
  }
  function initLangs() {
    var i18nLang = (window.GCC_I18N && window.GCC_I18N.lang) || "ko";
    var m = (i18nLang === "en") ? "en" : "ko";
    var o = (m === "ko") ? "vi" : "ko";
    try {
      var sm = localStorage.getItem("gcc.tr.me");
      var so = localStorage.getItem("gcc.tr.other");
      if (sm) m = sm;
      if (so) o = so;
    } catch (e) {}
    fillSelect($("trMe"), m);
    fillSelect($("trOther"), o);
    if (me() === other()) $("trOther").value = (me() === "ko" ? "en" : "ko");
    $("trMe").addEventListener("change", function () { savePrefs(); if (listening) restartRecognition(); });
    $("trOther").addEventListener("change", savePrefs);
    $("trSwap").addEventListener("click", function () {
      var a = me(), b = other();
      $("trMe").value = b;
      $("trOther").value = a;
      savePrefs();
      if (listening) restartRecognition();
    });
  }

  /* ── 번역 (MyMemory 무료 API) ── */
  function translate(text, fromCode, toCode, cb) {
    var from = langObj(fromCode), to = langObj(toCode);
    var q = String(text || "").trim().slice(0, 480);
    if (!q) { cb(new Error("empty")); return; }
    var url = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(q) +
      "&langpair=" + encodeURIComponent(from.mm + "|" + to.mm);
    fetch(url, { method: "GET" })
      .then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.json();
      })
      .then(function (j) {
        var out = j && j.responseData && j.responseData.translatedText ? decodeEntities(String(j.responseData.translatedText)) : "";
        var status = j && j.responseStatus ? Number(j.responseStatus) : 200;
        if (!out || status !== 200 || /MYMEMORY WARNING|USED ALL AVAILABLE|PLEASE SELECT TWO DISTINCT/i.test(out)) {
          throw new Error("bad_response");
        }
        cb(null, out);
      })
      .catch(function (err) { cb(err || new Error("network")); });
  }

  /* ── 결과 표시·기록 ── */
  function showResult(orig, trans, ok) {
    last = { orig: orig, trans: trans, ok: ok, from: me(), to: other() };
    $("trResult").hidden = false;
    $("trOrig").textContent = orig;
    $("trTrans").textContent = trans;
    $("trTrans").classList.toggle("is-fallback", !ok);
    addLog(orig, trans, me(), other(), ok);
  }

  function addLog(orig, trans, fromCode, toCode, ok) {
    log.push({ orig: orig, trans: trans, from: fromCode, to: toCode, ok: ok });
    if (log.length > MAX_LOG) log = log.slice(log.length - MAX_LOG);
    renderLog();
  }

  function renderLog() {
    var ol = $("trLog");
    if (!ol) return;
    ol.innerHTML = "";
    log.forEach(function (item) {
      var li = document.createElement("li");
      li.className = "tr-log-item" + (item.ok ? "" : " is-fallback");
      var tag = document.createElement("span");
      tag.className = "tr-log-tag";
      tag.textContent = langObj(item.from).label + " → " + langObj(item.to).label;
      var orig = document.createElement("span");
      orig.className = "tr-log-orig";
      orig.textContent = item.orig;
      var arrow = document.createElement("span");
      arrow.className = "tr-log-arrow";
      arrow.textContent = "→";
      var trans = document.createElement("span");
      trans.className = "tr-log-trans";
      trans.textContent = item.trans;
      li.appendChild(tag);
      li.appendChild(orig);
      li.appendChild(arrow);
      li.appendChild(trans);
      ol.appendChild(li);
    });
    var empty = $("trLogEmpty");
    if (empty) empty.hidden = log.length > 0;
  }

  /* ── 번역 실행 (음성 확정 문장 / 직접 입력 공용) ── */
  function runTranslate(text) {
    var src = String(text || "").trim();
    if (!src) { setMsg(t("tr.placeholder"), "err"); return; }
    if (me() === other()) { setMsg(t("tr.same"), "err"); return; }
    setMsg("…", "");
    translate(src, me(), other(), function (err, out) {
      if (err) {
        // 실패 시 원문 유지 — 가짜 번역문을 만들지 않는다.
        setMsg(t("tr.err.net"), "err");
        showResult(src, src, false);
        return;
      }
      setMsg("", "");
      showResult(src, out, true);
    });
  }

  /* ── 음성 인식 ── */
  function setListenUI() {
    var btn = $("trMicBtn");
    var state = $("trListenState");
    if (btn) {
      btn.textContent = listening ? "⏹ " + stripEmoji(t("tr.stop")) : t("tr.start");
      btn.classList.toggle("is-listening", listening);
      btn.setAttribute("aria-pressed", listening ? "true" : "false");
    }
    if (state) state.textContent = listening ? t("tr.listening") : "";
  }
  function stripEmoji(s) { return String(s).replace(/^[^\uAC00-\uD7A3A-Za-z0-9가-힣]+/, "").trim() || s; }

  function stopRecognition() {
    listening = false;
    try { if (rec) rec.stop(); } catch (e) {}
    setListenUI();
  }
  function restartRecognition() {
    try { if (rec) rec.stop(); } catch (e) {}
    setTimeout(function () { if (listening) startRecognition(); }, 250);
  }

  function startRecognition() {
    if (!SR) { setMsg(t("tr.err.mic"), "err"); return; }
    try {
      rec = new SR();
      var l = langObj(me());
      rec.lang = l.locale;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onresult = function (ev) {
        var interim = "";
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var res = ev.results[i];
          var txt = res[0] ? res[0].transcript : "";
          if (res.isFinal) {
            var fin = txt.trim();
            if (fin) {
              $("trInterim").textContent = "";
              runTranslate(fin);
            }
          } else {
            interim += txt;
          }
        }
        $("trInterim").textContent = interim ? "🎧 " + interim : "";
      };
      rec.onerror = function (ev) {
        var code = ev && ev.error ? ev.error : "";
        if (code === "not-allowed" || code === "service-not-allowed") {
          listening = false;
          setListenUI();
          setMsg(t("tr.err.micPerm"), "err");
        } else if (code === "no-speech" || code === "aborted") {
          // 계속 듣기 상태면 onend에서 재시작
        } else if (code === "network") {
          listening = false;
          setListenUI();
          setMsg(t("tr.err.net"), "err");
        }
      };
      rec.onend = function () {
        if (listening) {
          setTimeout(function () { if (listening) { try { rec.start(); } catch (e) {} } }, 400);
        }
      };
      rec.start();
      listening = true;
      setMsg("", "");
      setListenUI();
    } catch (e) {
      listening = false;
      setListenUI();
      setMsg(t("tr.err.mic"), "err");
    }
  }

  /* ── 읽어 주기 (TTS) · 복사 ── */
  function speakLast() {
    if (!last || !last.trans) return;
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(last.trans);
      u.lang = langObj(last.to).locale;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function copyLast(btn) {
    if (!last || !last.trans) return;
    var txt = last.trans;
    function done(ok) {
      if (!btn) return;
      if (!btn.getAttribute("data-label")) btn.setAttribute("data-label", btn.textContent);
      btn.textContent = ok ? "✓ " + t("tr.copied") : t("tr.copy");
      setTimeout(function () { var l = btn.getAttribute("data-label"); if (l) btn.textContent = l; }, 1500);
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = txt; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta); done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { done(true); }, fallback);
    } else fallback();
  }

  function boot() {
    if (!$("trMicBtn")) return;
    initLangs();
    setListenUI();
    renderLog();

    $("trMicBtn").addEventListener("click", function () {
      if (listening) { stopRecognition(); return; }
      if (me() === other()) { setMsg(t("tr.same"), "err"); return; }
      startRecognition();
    });
    $("trGo").addEventListener("click", function () { runTranslate($("trText").value); });
    $("trText").addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); runTranslate($("trText").value); }
    });
    $("trSpeakBtn").addEventListener("click", speakLast);
    $("trCopyBtn").addEventListener("click", function () { copyLast($("trCopyBtn")); });
    $("trClearLog").addEventListener("click", function () { log = []; renderLog(); });
    document.addEventListener("gcc:langchange", function () { setListenUI(); renderLog(); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
