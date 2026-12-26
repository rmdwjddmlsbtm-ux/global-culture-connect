/* 글로벌 인연 · 문화교류 커뮤니티 — 관리자 입회 1:1 화상대화실
 *  - 참여자: 방 ID + 6자리 관리자 승인 코드 확인 → Jitsi Meet 방(iframe) 입장
 *  - 운영자: 운영자 코드 확인 → 새 세션(방 ID + 승인 코드) 생성 → Jitsi External API로 입장,
 *            전체 마이크 음소거(대화 차단) · 참가자 내보내기 · 대화 종료
 *  - 정적 사이트(서버 없음) 시범용: 승인 코드는 방 ID와 내장 비밀값으로 계산(해시)해 대조합니다.
 *    강한 인증이 아니므로 정식 운영 전에는 서버 인증으로 바꿔야 합니다. */
(function () {
  "use strict";

  var JITSI_DOMAIN = "meet.jit.si";
  var ROOM_PREFIX = "GlobalCultureConnect-";
  var SECRET = "GCC-TRIAL-2026-7f3a9c2e5b1d";
  var OPERATOR_HASH = "38596d6e4793a28a58d5db8e27db1e77e26d711bdd346d1c9350ee02ddac0f43";
  var OP_FLAG = "gcc_op_unlocked";
  var EMAIL = "jyd36407899@hanmail.net";
  var CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  var api = null;
  var currentRoom = "";
  var currentSession = null;
  var refreshTimer = null;

  function t(k, fb) {
    var v = window.GCC_I18N ? window.GCC_I18N.t(k) : "";
    return v || fb || k;
  }
  function $(id) { return document.getElementById(id); }
  function setMsg(el, text, cls) {
    if (!el) return;
    el.textContent = text || "";
    el.className = "form-msg " + (cls || "");
  }

  /* ── 문자열·방 ID ── */
  function normRoom(s) {
    return String(s || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
  }
  function validRoom(r) {
    return /^[A-Z0-9][A-Z0-9-]{2,23}$/.test(r);
  }
  function genRoom() {
    var a = "", b = "";
    var buf = new Uint32Array(8);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(buf);
    else for (var i = 0; i < 8; i++) buf[i] = Math.floor(Math.random() * 4294967296);
    for (var j = 0; j < 4; j++) {
      a += CHARS[buf[j] % CHARS.length];
      b += CHARS[buf[j + 4] % CHARS.length];
    }
    return "GCC-" + a + "-" + b;
  }
  function cleanName(s) {
    return String(s || "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, 20) || t("vp.name.default", "참여자");
  }

  /* ── 해시 (Web Crypto) ── */
  function hasSubtle() {
    return !!(window.crypto && crypto.subtle && crypto.subtle.digest && window.TextEncoder);
  }
  function sha256Hex(str) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (buf) {
      var bytes = new Uint8Array(buf), out = "";
      for (var i = 0; i < bytes.length; i++) out += ("0" + bytes[i].toString(16)).slice(-2);
      return out;
    });
  }
  function deriveCode(room) {
    return sha256Hex("GCC-APPROVAL|" + room + "|" + SECRET).then(function (h) {
      var n = parseInt(h.slice(0, 8), 16) % 1000000;
      return ("000000" + n).slice(-6);
    });
  }

  /* ── 화면 상태 ── */
  function showStage(room, admin) {
    currentRoom = room;
    $("vStageRoom").textContent = room;
    $("vStage").classList.add("is-open");
    $("vAdminBar").classList.toggle("is-open", !!admin);
    var subj = "[긴급 신고] 글로벌 인연 화상대화실 - 방 " + room;
    var body = "방 ID: " + room + "\n신고 대상 닉네임: \n신고 유형: \n신고 내용: \n";
    $("vReportLink").href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(body);
    try { $("vStage").scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
  }

  function disposeMeeting() {
    if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null; }
    if (api) {
      try { api.dispose(); } catch (e) {}
      api = null;
    }
    $("vFrameHost").innerHTML = "";
    $("vStage").classList.remove("is-open");
    $("vAdminBar").classList.remove("is-open");
    $("vParticipants").innerHTML = "";
    $("vKickSel").innerHTML = "";
  }

  /* ── 참여자: Jitsi iframe ── */
  function openParticipant(room, name) {
    disposeMeeting();
    var ifr = document.createElement("iframe");
    ifr.className = "stage-frame";
    ifr.title = "Admin-supervised video room " + room;
    ifr.setAttribute("allow", "camera; microphone; fullscreen; display-capture; autoplay; clipboard-write");
    ifr.src = "https://" + JITSI_DOMAIN + "/" + encodeURIComponent(ROOM_PREFIX + room) +
      "#userInfo.displayName=" + encodeURIComponent(JSON.stringify(name)) +
      "&config.prejoinPageEnabled=true&config.startWithAudioMuted=true&config.startWithVideoMuted=true&config.requireDisplayName=true";
    $("vFrameHost").appendChild(ifr);
    showStage(room, false);
  }

  /* ── 운영자: Jitsi External API + 관리자 도구 ── */
  function loadJitsiApi(cb) {
    if (window.JitsiMeetExternalAPI) return cb(null);
    var s = document.createElement("script");
    s.src = "https://" + JITSI_DOMAIN + "/external_api.js";
    s.async = true;
    s.onload = function () { cb(window.JitsiMeetExternalAPI ? null : new Error("api")); };
    s.onerror = function () { cb(new Error("load")); };
    document.head.appendChild(s);
  }

  function openOperator(room, name) {
    disposeMeeting();
    loadJitsiApi(function (err) {
      if (err || !window.JitsiMeetExternalAPI) {
        openParticipant(room, name);
        setMsg($("vAdminMsg"), "Jitsi 관리자 도구를 불러오지 못해 기본 화면으로 연결했습니다.", "err");
        return;
      }
      var holder = document.createElement("div");
      holder.className = "stage-frame";
      holder.id = "vApiHolder";
      $("vFrameHost").appendChild(holder);
      try {
        api = new window.JitsiMeetExternalAPI(JITSI_DOMAIN, {
          roomName: ROOM_PREFIX + room,
          parentNode: holder,
          width: "100%",
          height: "100%",
          userInfo: { displayName: name || "운영자" },
          configOverwrite: {
            prejoinPageEnabled: true,
            startWithAudioMuted: true,
            requireDisplayName: true,
            disableDeepLinking: true
          }
        });
      } catch (e) {
        api = null;
        openParticipant(room, name);
        setMsg($("vAdminMsg"), "Jitsi 관리자 도구 연결 실패 — 기본 화면으로 연결했습니다.", "err");
        return;
      }
      api.on("videoConferenceJoined", refreshParticipants);
      api.on("participantJoined", refreshParticipants);
      api.on("participantLeft", refreshParticipants);
      api.on("participantKicked", refreshParticipants);
      api.on("readyToClose", function () { disposeMeeting(); });
      refreshTimer = setInterval(refreshParticipants, 4000);
      refreshParticipants();
    });
    showStage(room, true);
    setMsg($("vAdminMsg"), "", "");
  }

  function getParticipants() {
    var arr = [];
    if (!api) return arr;
    try { arr = api.getParticipantsInfo() || []; } catch (e) { arr = []; }
    return arr;
  }

  function refreshParticipants() {
    if (!api) return;
    var arr = getParticipants();
    var ul = $("vParticipants"), sel = $("vKickSel");
    if (!ul || !sel) return;
    ul.innerHTML = "";
    sel.innerHTML = "";
    arr.forEach(function (p) {
      var nm = p.displayName || p.formattedDisplayName || "Guest";
      var li = document.createElement("li");
      li.appendChild(document.createTextNode(nm));
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = "⏏";
      b.title = t("vp.admin.kick");
      b.addEventListener("click", function () { kickParticipant(p.participantId, nm); });
      li.appendChild(b);
      ul.appendChild(li);

      var o = document.createElement("option");
      o.value = p.participantId;
      o.textContent = nm;
      sel.appendChild(o);
    });
    $("vPartEmpty").style.display = arr.length ? "none" : "block";
  }

  function kickParticipant(pid, nm) {
    if (!api || !pid) return;
    if (!window.confirm(t("vp.admin.kick") + (nm ? " — " + nm : "") + "?")) return;
    try { api.executeCommand("kickParticipant", pid); } catch (e) {}
    setMsg($("vAdminMsg"), t("vp.admin.kicked", "내보냈습니다."), "ok");
    setTimeout(refreshParticipants, 600);
  }

  /* ── 이벤트 연결 ── */
  function init() {
    var roomIn = $("vRoom"), codeIn = $("vCode");
    if (!roomIn) return;

    roomIn.addEventListener("input", function () {
      var v = normRoom(roomIn.value);
      if (v !== roomIn.value) roomIn.value = v;
    });
    codeIn.addEventListener("input", function () {
      var v = String(codeIn.value || "").replace(/[^0-9]/g, "").slice(0, 6);
      if (v !== codeIn.value) codeIn.value = v;
    });

    $("vGenBtn").addEventListener("click", function () {
      roomIn.value = genRoom();
      setMsg($("vMsg"), "", "");
      try { codeIn.focus(); } catch (e) {}
    });

    $("vEnterBtn").addEventListener("click", function () {
      var m = $("vMsg");
      var room = normRoom(roomIn.value);
      roomIn.value = room;
      if (!validRoom(room)) { setMsg(m, t("vp.msg.badroom"), "err"); return; }
      if (!hasSubtle()) { setMsg(m, t("vp.msg.nossl"), "err"); return; }
      var code = String(codeIn.value || "").replace(/[^0-9]/g, "");
      if (code.length !== 6) { setMsg(m, t("vp.msg.badcode"), "err"); return; }
      var name = cleanName($("vName").value);
      setMsg(m, "…", "");
      deriveCode(room).then(function (expected) {
        if (expected !== code) { setMsg(m, t("vp.msg.badcode"), "err"); return; }
        setMsg(m, t("vp.msg.ok"), "ok");
        openParticipant(room, name);
      }).catch(function () {
        setMsg(m, t("vp.msg.nossl"), "err");
      });
    });

    $("vLeaveBtn").addEventListener("click", function () {
      if (!window.confirm(t("vp.leave.confirm", "대화실에서 나갈까요?"))) return;
      if (api) { try { api.executeCommand("hangup"); } catch (e) {} }
      disposeMeeting();
    });

    /* 운영자 코드 확인 */
    function unlockOperator() {
      var omsg = $("opMsg");
      var input = String($("opCode").value || "").trim();
      if (!input) { setMsg(omsg, t("vp.op.bad"), "err"); return; }
      if (!hasSubtle()) { setMsg(omsg, t("vp.msg.nossl"), "err"); return; }
      sha256Hex(input).then(function (h) {
        if (h !== OPERATOR_HASH) { setMsg(omsg, t("vp.op.bad"), "err"); return; }
        try { sessionStorage.setItem(OP_FLAG, "1"); } catch (e) {}
        $("opTools").hidden = false;
        $("opCode").value = "";
        setMsg(omsg, t("vp.op.ok"), "ok");
      }).catch(function () { setMsg(omsg, t("vp.msg.nossl"), "err"); });
    }
    $("opUnlockBtn").addEventListener("click", unlockOperator);
    $("opCode").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); unlockOperator(); } });

    /* 새 세션 만들기 */
    $("opMakeBtn").addEventListener("click", function () {
      if (!hasSubtle()) { setMsg($("opMsg"), t("vp.msg.nossl"), "err"); return; }
      var room = genRoom();
      deriveCode(room).then(function (code) {
        currentSession = { room: room, code: code };
        $("opRoomOut").textContent = room;
        $("opCodeOut").textContent = code;
        $("opInvite").value = inviteText(room, code);
        $("opSession").classList.add("is-open");
      });
    });

    $("opCopyBtn").addEventListener("click", function () {
      var ta = $("opInvite");
      if (!ta.value) return;
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ta.value).then(function () { flashCopy(this, true); }.bind(this), function () {});
      }
      if (ok) flashCopy(this, true);
    }.bind($("opCopyBtn")));

    $("opEnterBtn").addEventListener("click", function () {
      if (!currentSession) { setMsg($("opMsg"), t("vp.op.make"), "err"); return; }
      var nm = cleanName($("vName").value) || "운영자";
      openOperator(currentSession.room, nm === t("vp.name.default", "참여자") ? "운영자" : nm);
    });

    /* 관리자 도구 */
    $("vMuteBtn").addEventListener("click", function () {
      if (!api) { setMsg($("vAdminMsg"), t("vp.admin.nokey", "운영자 코드를 먼저 확인해 주세요."), "err"); return; }
      if (!window.confirm(t("vp.admin.confirmMute"))) return;
      try { api.executeCommand("muteEveryone"); } catch (e) {}
      setMsg($("vAdminMsg"), t("vp.admin.muted", "전체 마이크를 음소거했습니다."), "ok");
    });
    $("vKickBtn").addEventListener("click", function () {
      var sel = $("vKickSel");
      if (!api || !sel.value) return;
      kickParticipant(sel.value, sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].textContent : "");
    });
    $("vEndBtn").addEventListener("click", function () {
      if (!api) return;
      if (!window.confirm(t("vp.admin.confirmEnd"))) return;
      getParticipants().forEach(function (p) {
        try { api.executeCommand("kickParticipant", p.participantId); } catch (e) {}
      });
      try { api.executeCommand("hangup"); } catch (e) {}
      setTimeout(disposeMeeting, 1200);
    });

    /* Google Meet / Zoom 대체 */
    $("vMeetBtn").addEventListener("click", function () {
      var raw = String($("vMeetUrl").value || "").trim();
      var m = $("vMeetMsg");
      try {
        var u = new URL(raw);
        var ok = u.protocol === "https:" && (u.hostname === "meet.google.com" || u.hostname === "zoom.us" || u.hostname.slice(-8) === ".zoom.us");
        if (!ok) throw new Error("bad");
        setMsg(m, "", "");
        window.open(u.href, "_blank", "noopener");
      } catch (e) {
        setMsg(m, t("vp.meet.bad"), "err");
      }
    });

    /* 주소에 ?room=... 이 있으면 채워 둠 */
    try {
      var sp = new URLSearchParams(location.search);
      if (sp.get("room")) roomIn.value = normRoom(sp.get("room"));
    } catch (e) {}

    /* 이전에 연 운영자 모드 복원(같은 탭) */
    try { if (sessionStorage.getItem(OP_FLAG) === "1") $("opTools").hidden = false; } catch (e) {}
  }

  function flashCopy(btn, ok) {
    if (!btn) return;
    if (!btn.getAttribute("data-label")) btn.setAttribute("data-label", btn.textContent);
    btn.textContent = ok ? "✓ " + t("common.copied", "복사 완료!") : t("common.copyfail", "복사 실패");
    setTimeout(function () { btn.textContent = btn.getAttribute("data-label"); }, 1600);
  }

  function inviteText(room, code) {
    var host = location.origin + location.pathname;
    return [
      "[글로벌 인연 · 문화교류 커뮤니티]",
      "관리자 입회 1:1 화상대화 초대입니다.",
      "",
      "■ 방 ID: " + room,
      "■ 승인 코드: " + code,
      "■ 입장 주소: " + host,
      "",
      "1) 위 주소를 열고 방 ID와 승인 코드를 입력하세요.",
      "2) 운영자가 먼저 입장한 뒤에 화상 화면이 열립니다.",
      "3) 대화는 운영자 입회 아래 진행되며 금전 요구·녹화·캡처는 금지입니다.",
      "문의: 010-8431-5550"
    ].join("\n");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.addEventListener("beforeunload", function () {
    if (api) { try { api.dispose(); } catch (e) {} }
  });
})();
