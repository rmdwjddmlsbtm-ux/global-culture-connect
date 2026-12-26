/* 글로벌 인연 · 문화교류 커뮤니티 — 갤러리·여행지·지역푸드 렌더링 스크립트
   - 카드 데이터: extra-i18n.js 의 window.GCC_SHOWCASE_CARDS
   - 국가/지역 필터 탭, 라이트박스 미리보기 모달, '관심 등록' → ① 프로필 관심 문화·언어 자동 채움
   - 모든 문구는 6개 언어(GCC_I18N)로 렌더링되며, 언어를 바꾸면 즉시 다시 그립니다. */
(function () {
  "use strict";

  var CARDS = (window.GCC_SHOWCASE_CARDS || { dest: [], food: [] });
  var FILTERS = [
    { id: "all", key: "filter.all", flag: "🌍" },
    { id: "kr", key: "region.kr", flag: "🇰🇷" },
    { id: "jp", key: "region.jp", flag: "🇯🇵" },
    { id: "cn", key: "region.cn", flag: "🇨🇳" },
    { id: "vn", key: "region.vn", flag: "🇻🇳" },
    { id: "th", key: "region.th", flag: "🇹🇭" },
    { id: "eu", key: "region.eu", flag: "🇪🇺" },
    { id: "us", key: "region.us", flag: "🌎" }
  ];
  var FLAG = { kr: "🇰🇷", jp: "🇯🇵", cn: "🇨🇳", vn: "🇻🇳", th: "🇹🇭", eu: "🇪🇺", us: "🌎" };
  var state = { dest: "all", food: "all" };
  var modalState = null; // {kind:'gallery'|'card', key, type}
  var lastFocus = null;

  function t(key, lang) {
    return (window.GCC_I18N && window.GCC_I18N.t(key, lang)) || key;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function findCard(type, key) {
    var list = CARDS[type] || [];
    for (var i = 0; i < list.length; i++) if (list[i].k === key) return list[i];
    return null;
  }

  /* ── 필터 탭 ── */
  function renderTabs(type) {
    var host = document.getElementById(type === "dest" ? "destTabs" : "foodTabs");
    if (!host) return;
    host.innerHTML = "";
    FILTERS.forEach(function (f) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "filter-tab";
      b.setAttribute("data-filter", f.id);
      b.setAttribute("aria-pressed", state[type] === f.id ? "true" : "false");
      b.textContent = f.flag + " " + t(f.key);
      b.addEventListener("click", function () {
        state[type] = f.id;
        renderTabs(type);
        renderGrid(type);
      });
      host.appendChild(b);
    });
  }

  /* ── 카드 그리드 ── */
  function cardEl(card, type) {
    var art = el("article", "place-card");
    art.setAttribute("data-r", card.r);

    var media = el("button", "place-media");
    media.type = "button";
    media.setAttribute("data-open", card.k);
    media.setAttribute("data-type", type);
    media.setAttribute("aria-label", t(card.k + ".t"));
    var img = el("img");
    img.src = card.img;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 800;
    img.height = 500;
    media.appendChild(img);
    media.appendChild(el("span", "place-region", FLAG[card.r] + " " + t("region." + card.r)));
    var zoom = el("span", "place-zoom", "🔍");
    zoom.setAttribute("aria-hidden", "true");
    media.appendChild(zoom);
    media.addEventListener("click", function () { openCardModal(card.k, type); });
    art.appendChild(media);

    var body = el("div", "place-body");
    body.appendChild(el("h4", "place-title", t(card.k + ".t")));
    body.appendChild(el("p", "place-desc", t(card.k + ".d")));
    body.appendChild(el("p", "place-greet", "“" + t(card.k + ".g") + "”"));
    var act = el("div", "place-actions");
    var btn = el("button", "btn btn-interest", t("dest.interest"));
    btn.type = "button";
    btn.setAttribute("data-interest", card.k);
    act.appendChild(btn);
    body.appendChild(act);
    art.appendChild(body);
    return art;
  }

  function renderGrid(type) {
    var host = document.getElementById(type === "dest" ? "destGrid" : "foodGrid");
    if (!host) return;
    var list = CARDS[type] || [];
    var f = state[type];
    host.innerHTML = "";
    var shown = 0;
    list.forEach(function (card) {
      if (f !== "all" && card.r !== f) return;
      host.appendChild(cardEl(card, type));
      shown++;
    });
    host.setAttribute("data-count", String(shown));
  }

  /* ── 라이트박스 모달 ── */
  function lightbox() { return document.getElementById("lightbox"); }

  function renderModal() {
    var lb = lightbox();
    if (!lb || !modalState) return;
    var img = document.getElementById("lbImg");
    var badge = document.getElementById("lbBadge");
    var title = document.getElementById("lbTitle");
    var desc = document.getElementById("lbDesc");
    var greet = document.getElementById("lbGreet");
    var extra = document.getElementById("lbExtra");
    var actions = document.getElementById("lbActions");
    var interest = document.getElementById("lbInterest");

    if (modalState.kind === "gallery") {
      img.src = modalState.img;
      img.alt = t(modalState.tk);
      badge.hidden = true;
      title.textContent = t(modalState.tk);
      desc.textContent = t(modalState.dk);
      greet.hidden = true;
      extra.hidden = true;
      extra.innerHTML = "";
      actions.hidden = true;
      interest.hidden = true;
      return;
    }
    var card = findCard(modalState.type, modalState.key);
    if (!card) return;
    img.src = card.img;
    img.alt = t(card.k + ".t");
    badge.hidden = false;
    badge.textContent = FLAG[card.r] + " " + t("region." + card.r);
    title.textContent = t(card.k + ".t");
    desc.textContent = t(card.k + ".d");
    greet.hidden = false;
    greet.textContent = "“" + t(card.k + ".g") + "”";
    extra.hidden = false;
    extra.innerHTML = "";
    extra.appendChild(el("strong", "lb-extra-h", "💬 " + t("modal.detail")));
    extra.appendChild(el("p", "", t(card.k + ".x")));
    actions.hidden = false;
    interest.hidden = false;
    interest.textContent = t("dest.interest");
    interest.setAttribute("data-interest", card.k);
  }

  function openModal() {
    var lb = lightbox();
    if (!lb) return;
    lb.hidden = false;
    document.body.classList.add("lb-open");
    var close = document.getElementById("lbClose");
    if (close) { try { close.focus(); } catch (e) {} }
  }

  function openCardModal(key, type) {
    lastFocus = document.activeElement;
    modalState = { kind: "card", key: key, type: type };
    renderModal();
    openModal();
  }

  function openGalleryModal(btn) {
    lastFocus = document.activeElement;
    modalState = {
      kind: "gallery",
      img: btn.getAttribute("data-img"),
      tk: btn.getAttribute("data-tk"),
      dk: btn.getAttribute("data-dk")
    };
    renderModal();
    openModal();
  }

  function closeModal() {
    var lb = lightbox();
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    document.body.classList.remove("lb-open");
    modalState = null;
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ── '🤍 관심 등록' → ① 프로필 등록 신청의 관심 문화·언어 칸에 자동 채움 ── */
  function registerInterest(key) {
    var field = document.getElementById("pfInterest");
    if (!field) return;
    var koTitle = t(key + ".t", "ko");
    var entry = koTitle + " 문화·친구";
    var cur = String(field.value || "").trim();
    var parts = cur ? cur.split(/\s*,\s*/).filter(Boolean) : [];
    if (parts.indexOf(entry) === -1) parts.push(entry);
    var joined = parts.join(", ");
    if (joined.length > 60) joined = entry.slice(0, 60);
    field.value = joined;

    var note = document.getElementById("pfInterestNote");
    if (note) {
      note.textContent = t("dest.interestDone");
      note.hidden = false;
      note.className = "hint interest-note";
    }
    closeModal();

    var profile = document.getElementById("profile");
    if (profile && profile.scrollIntoView) {
      try { profile.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { profile.scrollIntoView(); }
    }
    field.classList.remove("pulse");
    void field.offsetWidth;
    field.classList.add("pulse");
    setTimeout(function () {
      try { field.focus({ preventScroll: true }); } catch (e) { try { field.focus(); } catch (e2) {} }
    }, 450);
  }

  function bindGlobal() {
    document.addEventListener("click", function (ev) {
      var tgt = ev.target;
      var interestBtn = tgt.closest ? tgt.closest("[data-interest]") : null;
      if (interestBtn) {
        registerInterest(interestBtn.getAttribute("data-interest"));
        return;
      }
      var galleryBtn = tgt.closest ? tgt.closest("[data-modal]") : null;
      if (galleryBtn) {
        openGalleryModal(galleryBtn);
        return;
      }
      if (tgt.closest && tgt.closest("[data-lb-close]")) {
        closeModal();
      }
    });
    var closeBtn = document.getElementById("lbClose");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeModal();
    });
    document.addEventListener("gcc:langchange", function () {
      renderTabs("dest");
      renderTabs("food");
      renderGrid("dest");
      renderGrid("food");
      if (modalState) renderModal();
    });
  }

  function boot() {
    bindGlobal();
    renderTabs("dest");
    renderTabs("food");
    renderGrid("dest");
    renderGrid("food");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
