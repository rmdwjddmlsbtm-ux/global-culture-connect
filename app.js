/* 글로벌 인연 · 문화교류 커뮤니티 — 첫 페이지 스크립트
   - 프로필 등록 신청: 브라우저(localStorage)에만 저장 → 미리보기 카드 → mailto 신청서
   - 사실 확인(신뢰 배지) 신청서 → mailto
   - 신고 센터 → mailto / 전화
   서버 전송은 전혀 없으며, 사용자가 메일 앱에서 "보내기"를 누를 때만 운영자에게 전달됩니다. */
(function () {
  "use strict";

  var ADMIN_EMAIL = "jyd36407899@hanmail.net";
  var STORE_KEY = "gcc_profiles_v1";
  var MAX_CARDS = 10;

  function t(key) {
    return (window.GCC_I18N && window.GCC_I18N.t(key)) || key;
  }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function clean(s, max) {
    return String(s == null ? "" : s)
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max || 200);
  }

  /* ── 저장소 (이 브라우저에만) ── */
  function load() {
    try {
      var a = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function save(a) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(a.slice(-MAX_CARDS))); } catch (e) {}
  }

  function copyText(txt, btn) {
    function feedback(ok) {
      if (!btn) return;
      if (!btn.getAttribute("data-label")) btn.setAttribute("data-label", btn.textContent);
      btn.textContent = ok ? "✓ " + t("common.copied") : t("common.copyfail");
      setTimeout(function () {
        var l = btn.getAttribute("data-label");
        if (l) btn.textContent = l;
      }, 1600);
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = txt;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      feedback(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { feedback(true); }, fallback);
    } else fallback();
  }

  /* ── 프로필 신청서 텍스트 / 메일 링크 ── */
  function profileText(p) {
    return [
      "안녕하세요, 글로벌 인연 · 문화교류 커뮤니티 시범 운영자님.",
      "아래 내용으로 프로필 등록을 신청합니다.",
      "",
      "■ 닉네임: " + p.nick,
      "■ 국적/거주지: " + p.loc,
      "■ 관심 문화·언어: " + p.interest,
      "■ 자기소개: " + p.bio,
      "■ 희망 교류 방식: " + p.mode,
      "■ 생년월일(선택): " + (p.birth ? p.birth + (p.birthCal === "lunar" ? " (음력)" : " (양력)") : "-"),
      "■ 태어난 시간(선택): " + (p.birthTime !== undefined && p.birthTime !== "" ? String(p.birthTime).padStart(2, "0") + ":00" : "-"),
      "■ 성별(선택): " + (p.gender ? genderLabel(p.gender) : "-"),
      "■ 사진: 메일에 첨부하지 않았습니다. (제출 방법 안내 요청)",
      "■ 개인정보 동의: 예 (브라우저에만 저장, 메일 발송 시 전달)",
      "■ 안전 수칙 동의: 예",
      "",
      "※ 신분증·주민등록번호·계좌번호는 적지 않았습니다.",
      "※ 시범 신청서 (브라우저에서 생성) · " + (p.created || "")
    ].join("\r\n");
  }
  function profileMailto(p) {
    return "mailto:" + ADMIN_EMAIL +
      "?subject=" + encodeURIComponent("[글로벌 인연] 프로필 등록 신청 - " + p.nick) +
      "&body=" + encodeURIComponent(profileText(p));
  }

  var MODE_KEYS = {
    "텍스트로 언어·문화 나누기": "profile.mode1",
    "관리자 입회 화상대화": "profile.mode2",
    "문화 소개 글 나누기": "profile.mode3",
    "위 방식 모두": "profile.mode4"
  };
  function modeLabel(v) {
    var k = MODE_KEYS[v];
    return k ? t(k) : (v || "");
  }
  var GENDER_KEYS = { f: "cp.gender.f", m: "cp.gender.m", o: "cp.gender.o" };
  function genderLabel(v) {
    var k = GENDER_KEYS[v];
    return k ? t(k) : (v || "");
  }

  /* ── 카드 만들기 (textContent만 사용) ── */
  function buildCard(p, opts) {
    opts = opts || {};
    var card = el("div", "pcard");

    var top = el("div", "pcard-top");
    var initial = Array.from(p.nick || "?").slice(0, 1).join("");
    top.appendChild(el("div", "pcard-avatar", initial));
    var meta = el("div");
    meta.appendChild(el("div", "pcard-name", p.nick));
    meta.appendChild(el("div", "pcard-sub", p.loc + (p.created ? " · " + p.created : "")));
    top.appendChild(meta);
    card.appendChild(top);

    var badges = el("div", "pcard-meta");
    badges.appendChild(el("span", p.verified ? "badge badge-verified" : "badge badge-pending",
      p.verified ? t("profile.badge.verified") : t("profile.badge.pending")));
    if (p.interest) badges.appendChild(el("span", "chip", p.interest));
    card.appendChild(badges);

    if (p.bio) card.appendChild(el("div", "pcard-bio", p.bio));

    var modeRow = el("div", "pcard-meta");
    modeRow.appendChild(el("span", "chip", modeLabel(p.mode)));
    if (p.birth) modeRow.appendChild(el("span", "chip", "🎂 " + p.birth + (p.birthCal === "lunar" ? " (음력)" : "")));
    if (p.gender) modeRow.appendChild(el("span", "chip", genderLabel(p.gender)));
    card.appendChild(modeRow);

    if (opts.mail) {
      var actions = el("div", "form-actions");
      var mail = el("a", "btn btn-primary btn-sm", t("profile.mail"));
      mail.href = profileMailto(p);
      actions.appendChild(mail);
      var copy = el("button", "btn btn-light btn-sm", t("profile.copy"));
      copy.type = "button";
      copy.addEventListener("click", function () { copyText(profileText(p), copy); });
      actions.appendChild(copy);
      card.appendChild(actions);
      card.appendChild(el("p", "", t("common.mailopen"))).style.cssText = "font-size:12.5px;color:#5b6b72;margin:8px 0 0";
    }
    return card;
  }

  var lastPreview = null;

  function showPreview(p) {
    lastPreview = p;
    var host = $("pfPreviewHost");
    if (!host) return;
    host.innerHTML = "";
    host.appendChild(buildCard(p, { mail: true }));
    host.hidden = false;
  }
  function renderPreview() {
    if (lastPreview) showPreview(lastPreview);
  }

  function renderSaved() {
    var list = $("pfSavedList");
    var empty = $("pfSavedEmpty");
    if (!list) return;
    var arr = load().slice().reverse();
    list.innerHTML = "";
    if (empty) empty.style.display = arr.length ? "none" : "block";
    arr.forEach(function (p) {
      var li = el("li", "pitem");
      var left = el("div");
      left.appendChild(el("strong", "", p.nick));
      var d = el("small");
      d.textContent = (p.loc || "") + " · " + (p.created || "");
      left.appendChild(d);
      li.appendChild(left);
      var right = el("div");
      right.style.cssText = "display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end";
      right.appendChild(el("span", p.verified ? "badge badge-verified" : "badge badge-pending",
        p.verified ? t("profile.badge.verified") : t("profile.badge.pending")));
      var view = el("button", "btn btn-light btn-sm", "👁");
      view.type = "button";
      view.title = "미리보기";
      view.addEventListener("click", function () {
        showPreview(p);
        try { $("pfPreviewHost").scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
      });
      right.appendChild(view);
      var del = el("button", "btn btn-light btn-sm", t("profile.saved.del"));
      del.type = "button";
      del.addEventListener("click", function () {
        if (!window.confirm(t("profile.saved.del") + "?")) return;
        save(load().filter(function (x) { return x.id !== p.id; }));
        if (lastPreview && lastPreview.id === p.id) {
          lastPreview = null;
          var host = $("pfPreviewHost");
          if (host) { host.innerHTML = ""; host.hidden = true; }
        }
        renderSaved();
      });
      right.appendChild(del);
      li.appendChild(right);
      list.appendChild(li);
    });
  }

  /* ── ① 프로필 신청 ── */
  function initProfile() {
    var form = $("profileForm");
    if (!form) return;
    var bio = $("pfBio");
    var counter = $("pfBioCount");
    if (bio && counter) {
      bio.addEventListener("input", function () { counter.textContent = bio.value.length + " / 200"; });
    }
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var msg = $("pfMsg");
      var birthEl = $("pfBirth");
      var birthVal = birthEl ? (birthEl.value || "").trim() : "";
      if (birthVal && !/^\d{4}-\d{2}-\d{2}$/.test(birthVal)) {
        msg.className = "form-msg err";
        msg.textContent = t("profile.birth.bad");
        return;
      }
      if (birthVal) {
        var by = parseInt(birthVal.slice(0, 4), 10);
        if (isNaN(by) || by < 1900 || by > 2020) {
          msg.className = "form-msg err";
          msg.textContent = t("profile.birth.bad");
          return;
        }
      }
      var timeEl = $("pfBirthTime");
      var genderEl = $("pfGender");
      var p = {
        id: "P-" + Date.now(),
        nick: clean($("pfNick").value, 20),
        loc: clean($("pfLoc").value, 40),
        interest: clean($("pfInterest").value, 60),
        bio: clean($("pfBio").value, 200),
        mode: $("pfMode").value,
        birth: birthVal,
        birthCal: "solar",
        birthTime: timeEl ? timeEl.value : "",
        gender: genderEl ? genderEl.value : "",
        verified: false,
        created: new Date().toISOString().slice(0, 10)
      };
      if (!p.nick || !p.loc || !p.interest || !p.bio) {
        msg.className = "form-msg err";
        msg.textContent = t("profile.msg.need");
        return;
      }
      if (!$("pfConsent1").checked || !$("pfConsent2").checked) {
        msg.className = "form-msg err";
        msg.textContent = t("profile.msg.consent");
        return;
      }
      var arr = load();
      arr.push(p);
      save(arr);
      showPreview(p);
      renderSaved();
      msg.className = "form-msg ok";
      msg.textContent = t("profile.msg.done");
      try { $("pfPreviewHost").scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
    });
    renderSaved();
  }

  /* ── ② 사실 확인 신청서 ── */
  function initVerify() {
    var form = $("verifyForm");
    if (!form) return;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var msg = $("vfMsg");
      var nick = clean($("vfNick").value, 20);
      var email = clean($("vfEmail").value, 60);
      var kind = $("vfKind").value;
      var memo = clean($("vfMemo").value, 80);
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!nick || !emailOk) {
        msg.className = "form-msg err";
        msg.textContent = t("verify.form.msg");
        return;
      }
      var body = [
        "안녕하세요, 글로벌 인연 · 문화교류 커뮤니티 운영자님.",
        "사실 확인(신뢰 배지)을 신청합니다.",
        "",
        "■ 닉네임: " + nick,
        "■ 확인 희망 항목: " + kind,
        "■ 답변 받을 이메일: " + email,
        "■ 메모: " + (memo || "-"),
        "",
        "※ 신분증·여권 사본·주민등록번호·계좌번호는 이 메일에 넣지 않았습니다.",
        "※ 화상 확인 일정을 답변으로 안내해 주세요. (운영자 010-8431-5550)"
      ].join("\r\n");
      var url = "mailto:" + ADMIN_EMAIL +
        "?subject=" + encodeURIComponent("[글로벌 인연] 사실 확인 신청 - " + nick) +
        "&body=" + encodeURIComponent(body);
      msg.className = "form-msg ok";
      msg.textContent = t("common.mailopen");
      window.location.href = url;
    });
  }

  /* ── ④ 신고 센터 ── */
  function initReport() {
    var form = $("reportForm");
    if (!form) return;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var msg = $("rpMsg");
      var target = clean($("rpTarget").value, 60);
      var kind = $("rpKind").value;
      var detail = clean($("rpDetail").value, 500);
      if (!target || !detail) {
        msg.className = "form-msg err";
        msg.textContent = t("safety.report.msg");
        return;
      }
      var body = [
        "[긴급 신고] 글로벌 인연 · 문화교류 커뮤니티",
        "",
        "■ 신고 대상 닉네임 / 방 ID: " + target,
        "■ 신고 유형: " + kind,
        "■ 신고 내용: " + detail,
        "■ 신고 일시: " + new Date().toLocaleString("ko-KR"),
        "",
        "※ 확인 즉시 대화 차단·이용 정지를 요청합니다."
      ].join("\r\n");
      var url = "mailto:" + ADMIN_EMAIL +
        "?subject=" + encodeURIComponent("[긴급 신고] " + kind + " - " + target) +
        "&body=" + encodeURIComponent(body);
      msg.className = "form-msg ok";
      msg.textContent = t("common.mailopen");
      window.location.href = url;
    });
  }

  function boot() {
    initProfile();
    initVerify();
    initReport();
    document.addEventListener("gcc:langchange", function () {
      renderPreview();
      renderSaved();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
