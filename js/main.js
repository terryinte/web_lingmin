/* ============================================================
   令敏科技官网 - 交互脚本
   ============================================================ */
(function () {
  "use strict";

  document.documentElement.classList.remove("no-js");

  var header = document.getElementById("siteHeader");
  var backTop = document.getElementById("backTop");

  /* ---------- 滚动：导航变色 + 返回顶部 ---------- */
  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    header.classList.toggle("scrolled", y > 40);
    backTop.classList.toggle("show", y > 500);
    scrollSpy(y);
  }

  /* ---------- 导航高亮（scroll spy）---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".main-nav a[href^='#']"));
  var sections = navLinks
    .map(function (a) {
      var el = document.querySelector(a.getAttribute("href"));
      return el ? { link: a, el: el } : null;
    })
    .filter(Boolean);

  function scrollSpy(y) {
    var pos = y + window.innerHeight * 0.32;
    var current = null;
    sections.forEach(function (s) {
      if (s.el.offsetTop <= pos) current = s;
    });
    if (!current && sections.length) current = sections[0];
    navLinks.forEach(function (a) {
      a.classList.toggle("active", current && a === current.link);
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 移动端汉堡菜单 ---------- */
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("mainNav");

  function closeNav() {
    nav.classList.remove("open");
    toggle.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  }

  toggle.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    toggle.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  nav.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", closeNav);
  });

  // 点击抽屉外部关闭
  document.addEventListener("click", function (e) {
    if (!nav.classList.contains("open")) return;
    if (nav.contains(e.target) || toggle.contains(e.target)) return;
    closeNav();
  });

  /* ---------- 滚动入场动画 ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- 案例按行业筛选 ---------- */
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll("#caseFilter .filter-btn"));
  var caseCards = Array.prototype.slice.call(document.querySelectorAll("#casesGrid .case-card"));
  var caseEmpty = document.getElementById("caseEmpty");

  if (filterBtns.length && caseCards.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cat = btn.getAttribute("data-cat");
        filterBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });

        var shown = 0;
        caseCards.forEach(function (card) {
          var match = cat === "all" || card.getAttribute("data-cat") === cat;
          card.classList.toggle("hide", !match);
          if (match) {
            shown++;
            // 过滤后新出现的卡片直接显示，不等滚动动画
            card.classList.add("visible");
          }
        });

        if (caseEmpty) caseEmpty.hidden = shown > 0;
      });
    });
  }

  /* ---------- 行业动态：默认 3 条，查看更多后分页 ---------- */
  var newsCards = Array.prototype.slice.call(document.querySelectorAll("#newsList .news-card"));
  var newsList = document.getElementById("newsList");
  var newsEmpty = document.getElementById("newsEmpty");
  var newsMore = document.getElementById("newsMore");
  var newsMoreWrap = document.getElementById("newsMoreWrap");
  var newsPager = document.getElementById("newsPager");
  var newsPrev = document.getElementById("newsPrev");
  var newsNext = document.getElementById("newsNext");
  var newsPageNums = document.getElementById("newsPageNums");
  var newsPageStatus = document.getElementById("newsPageStatus");
  var newsCollapse = document.getElementById("newsCollapse");
  var NEWS_PREVIEW = 3;
  var NEWS_PAGE_SIZE = 6;
  var newsMode = "preview";
  var newsPage = 1;

  function cardDate(card) {
    var time = card.querySelector("time");
    return (time && (time.getAttribute("datetime") || time.textContent)) || "";
  }

  function industryCards() {
    return newsCards
      .filter(function (card) {
        return card.getAttribute("data-cat") === "industry";
      })
      .sort(function (a, b) {
        return cardDate(b).localeCompare(cardDate(a));
      });
  }

  function scrollNewsIntoView() {
    var section = document.getElementById("news");
    if (!section) return;
    var top = section.getBoundingClientRect().top + (window.scrollY || document.documentElement.scrollTop) - (header.offsetHeight + 12);
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  function renderPageButtons(totalPages) {
    if (!newsPageNums) return;
    newsPageNums.innerHTML = "";
    for (var i = 1; i <= totalPages; i++) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "news-page-btn" + (i === newsPage ? " active" : "");
      btn.textContent = String(i);
      btn.setAttribute("aria-label", "第 " + i + " 页");
      if (i === newsPage) btn.setAttribute("aria-current", "page");
      btn.addEventListener("click", (function (page) {
        return function () {
          if (newsPage === page) return;
          newsPage = page;
          applyNewsView(true);
        };
      })(i));
      newsPageNums.appendChild(btn);
    }
  }

  function applyNewsView(shouldScroll) {
    var items = industryCards();
    var total = items.length;
    var totalPages = Math.max(1, Math.ceil(total / NEWS_PAGE_SIZE));
    if (newsPage > totalPages) newsPage = totalPages;
    if (newsPage < 1) newsPage = 1;

    newsCards.forEach(function (card) {
      var isIndustry = card.getAttribute("data-cat") === "industry";
      card.classList.toggle("hide", !isIndustry);
    });

    var start = 0;
    var end = NEWS_PREVIEW;
    if (newsMode === "paged") {
      start = (newsPage - 1) * NEWS_PAGE_SIZE;
      end = start + NEWS_PAGE_SIZE;
    }

    items.forEach(function (card, index) {
      var show = total > 0 && index >= start && index < end;
      card.classList.toggle("news-folded", !show);
      if (show) card.classList.add("visible");
    });

    if (newsEmpty) newsEmpty.hidden = total > 0;

    var canExpand = total > NEWS_PREVIEW;
    if (newsMode === "preview") {
      if (newsMoreWrap) newsMoreWrap.hidden = !canExpand;
      if (newsMore) {
        newsMore.hidden = !canExpand;
        newsMore.setAttribute("aria-expanded", "false");
        newsMore.textContent = "查看更多（共 " + total + " 条）";
      }
      if (newsPager) newsPager.hidden = true;
    } else {
      if (newsMoreWrap) newsMoreWrap.hidden = true;
      if (newsMore) {
        newsMore.hidden = true;
        newsMore.setAttribute("aria-expanded", "true");
      }
      if (newsPager) newsPager.hidden = false;
      if (newsPrev) newsPrev.disabled = newsPage <= 1;
      if (newsNext) newsNext.disabled = newsPage >= totalPages;
      if (newsPageStatus) {
        newsPageStatus.textContent = "第 " + newsPage + " / " + totalPages + " 页 · 共 " + total + " 条";
      }
      renderPageButtons(totalPages);
    }

    if (newsList) {
      newsList.classList.remove("news-list-switching");
      void newsList.offsetWidth;
      newsList.classList.add("news-list-switching");
    }

    if (shouldScroll) scrollNewsIntoView();
  }

  applyNewsView(false);

  if (newsMore) {
    newsMore.addEventListener("click", function () {
      newsMode = "paged";
      newsPage = 1;
      applyNewsView(true);
    });
  }

  if (newsCollapse) {
    newsCollapse.addEventListener("click", function () {
      newsMode = "preview";
      newsPage = 1;
      applyNewsView(true);
    });
  }

  if (newsPrev) {
    newsPrev.addEventListener("click", function () {
      if (newsPage <= 1) return;
      newsPage -= 1;
      applyNewsView(true);
    });
  }

  if (newsNext) {
    newsNext.addEventListener("click", function () {
      var totalPages = Math.max(1, Math.ceil(industryCards().length / NEWS_PAGE_SIZE));
      if (newsPage >= totalPages) return;
      newsPage += 1;
      applyNewsView(true);
    });
  }

  /* ---------- 返回顶部 ---------- */
  backTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* ---------- 微信二维码点击放大 ---------- */
  var qrLightbox = document.getElementById("qrLightbox");
  var qrLightboxImg = document.getElementById("qrLightboxImg");
  var qrLightboxName = document.getElementById("qrLightboxName");
  if (qrLightbox) {
    function openQr(btn) {
      var img = btn.querySelector("img");
      var name = btn.getAttribute("data-name") || "";
      qrLightboxImg.src = img.getAttribute("src");
      qrLightboxImg.alt = img.alt;
      qrLightboxName.textContent = name;
      qrLightbox.hidden = false;
      document.body.style.overflow = "hidden";
      qrLightbox.querySelector(".qr-lightbox-close").focus();
    }
    function closeQr() {
      if (qrLightbox.hidden) return;
      qrLightbox.hidden = true;
      document.body.style.overflow = "";
    }
    Array.prototype.forEach.call(document.querySelectorAll(".wechat-qr"), function (btn) {
      btn.addEventListener("click", function () { openQr(btn); });
    });
    qrLightbox.addEventListener("click", function (e) {
      if (e.target.closest("[data-qr-close]")) closeQr();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeQr();
    });
  }

  /* ---------- 页脚年份 ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();
})();
