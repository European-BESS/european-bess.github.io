(function () {
  const CURRENT_LANG = document.documentElement.dataset.lang || "en";
  const languages = Array.isArray(window.KONJA_LANGUAGES) ? window.KONJA_LANGUAGES : [];
  const currentLangObj = languages.find((l) => l.code === CURRENT_LANG) || languages[0] || {
    code: CURRENT_LANG,
    flag: "🌐",
    native: CURRENT_LANG.toUpperCase(),
    dir: "ltr"
  };

  const i18nRoot = window.I18N_DATA || {};
  const data = i18nRoot[CURRENT_LANG] || i18nRoot.en || {};
  const domain = (window.KONJA_DOMAIN || "https://konjabess.com").replace(/\/+$/, "");

  const escapeHtml = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const sanitizeUrl = (url, fallback = "#") => {
    const raw = String(url ?? "").trim();
    if (!raw) return fallback;
    if (/^(https?:\/\/|mailto:|tel:|#)/i.test(raw)) return raw;
    if (raw.startsWith("data:image/")) return raw;
    return fallback;
  };

  const resolveAssetSrc = (src) => {
    const raw = String(src ?? "").trim();
    if (!raw) return "/assets/global-network.png";
    if (/^(https?:\/\/|data:|blob:)/i.test(raw)) return raw;
    const cleaned = raw
      .replace(/^\/+/, "")
      .replace(/^(\.\.\/)+/, "")
      .replace(/^(?:[a-z]{2}(?:-[A-Z]{2})?\/)+(?=assets\/)/i, "");
    return `/${cleaned}`;
  };

  const dir = (data && data.dir) || (currentLangObj && currentLangObj.dir) || "ltr";
  document.documentElement.setAttribute("dir", dir);
  document.documentElement.setAttribute("lang", CURRENT_LANG);

  if (data.seo) {
    const setMeta = (sel, attr, val) => {
      const el = document.querySelector(sel);
      if (el && val) el.setAttribute(attr, val);
    };
    setMeta('meta[name="description"]', "content", data.seo.description);
    setMeta('meta[name="keywords"]', "content", data.seo.keywords);
    setMeta('meta[property="og:title"]', "content", data.seo.title);
    setMeta('meta[property="og:description"]', "content", data.seo.description);
  }

  if (languages.length > 0 && !document.querySelector('link[rel="alternate"][hreflang]')) {
    const frag = document.createDocumentFragment();
    languages.forEach((l) => {
      const link = document.createElement("link");
      link.rel = "alternate";
      link.hreflang = l.code;
      link.href = `${domain}/${l.code}`;
      frag.appendChild(link);
    });
    const xdef = document.createElement("link");
    xdef.rel = "alternate";
    xdef.hreflang = "x-default";
    xdef.href = `${domain}/en`;
    frag.appendChild(xdef);
    document.head.appendChild(frag);
  }

  const getByPath = (obj, path) =>
    String(path || "")
      .split(".")
      .reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const val = getByPath(data, el.dataset.i18n);
    if (typeof val === "string") el.textContent = val;
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const val = getByPath(data, el.dataset.i18nPlaceholder);
    if (typeof val === "string") el.setAttribute("placeholder", val);
  });

  // Hero stats
  const statsEl = document.getElementById("hero-stats");
  if (statsEl && data.hero && Array.isArray(data.hero.stats)) {
    statsEl.innerHTML = data.hero.stats
      .map(
        (s) =>
          `<div class="bg-white/90 border border-slate-200 rounded-xl p-4 shadow-sm"><div class="text-2xl font-extrabold text-slate-900">${escapeHtml(s.value)}</div><div class="text-xs text-slate-600 mt-1">${escapeHtml(s.label)}</div></div>`
      )
      .join("");
  }

  // Values
  const valuesEl = document.getElementById("about-values");
  if (valuesEl && data.about && Array.isArray(data.about.values)) {
    valuesEl.innerHTML = data.about.values
      .map(
        (v) =>
          `<div class="bg-slate-50 border border-slate-200 rounded-2xl p-6"><h3 class="text-base font-bold text-slate-900 mb-2">${escapeHtml(v.title)}</h3><p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(v.text)}</p></div>`
      )
      .join("");
  }

  // Cert badges & partners
  const certsEl = document.getElementById("cert-badges");
  if (certsEl && data.about && Array.isArray(data.about.certBadges)) {
    certsEl.innerHTML = data.about.certBadges
      .map(
        (b) =>
          `<span class="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-semibold">${escapeHtml(b)}</span>`
      )
      .join("");
  }
  const partnersEl = document.getElementById("partners-line");
  if (partnersEl && data.about && data.about.partners) partnersEl.textContent = data.about.partners;

  // Milestones
  const histEl = document.getElementById("history-grid");
  if (histEl && data.history && Array.isArray(data.history.milestones)) {
    histEl.innerHTML = data.history.milestones
      .map(
        (m) =>
          `<div class="bg-white border border-slate-200 rounded-xl p-5"><div class="text-sm font-extrabold text-[#0057E7] mb-1">${escapeHtml(m.year)}</div><p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${escapeHtml(m.text)}</p></div>`
      )
      .join("");
  }

  // Products
  const filtersEl = document.getElementById("product-filters");
  const gridEl = document.getElementById("product-grid");
  const ctaLabel = escapeHtml((data.nav && data.nav.cta) || "Get a Quote");

  function renderProducts(filter) {
    if (!gridEl || !data.products) return;
    const items = (data.products.items || []).filter((p) => filter === "all" || p.category === filter);
    gridEl.innerHTML = items
      .map(
        (p) => `
        <article class="kj-spotlight bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div>
            <div class="flex items-center justify-between gap-2 mb-3">
              <span class="text-xs font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700">${escapeHtml(p.model)}</span>
              <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full ${p.category === "container" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-[#0057E7]"}">${escapeHtml(p.cooling)}</span>
            </div>
            <h3 class="text-lg font-bold text-slate-900 mb-4">${escapeHtml(p.title)}</h3>
          </div>
          <div>
            <ul class="space-y-1.5 pt-4 border-t border-slate-100 mb-5">
              ${(p.specs || [])
                .map(
                  (sp) =>
                    `<li class="flex items-start gap-2 text-xs sm:text-sm text-slate-700"><span class="w-1.5 h-1.5 rounded-full bg-[#00B86B] mt-2 shrink-0"></span><span>${escapeHtml(sp)}</span></li>`
                )
                .join("")}
            </ul>
            <a href="#inquiry" class="inline-flex items-center justify-center w-full py-2.5 rounded-xl bg-slate-900 hover:bg-[#0057E7] text-white text-xs sm:text-sm font-semibold transition-colors">${ctaLabel} →</a>
          </div>
        </article>`
      )
      .join("");
  }

  if (filtersEl && data.products && data.products.filters) {
    const keys = ["all", "cabinet", "container"];
    filtersEl.innerHTML = keys
      .map(
        (k, i) =>
          `<button type="button" data-filter="${k}" class="filter-btn px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 text-slate-700 ${i === 0 ? "active" : ""}">${escapeHtml(data.products.filters[k] || k)}</button>`
      )
      .join("");
    renderProducts("all");
    if (!filtersEl.dataset.bound) {
      filtersEl.dataset.bound = "1";
      filtersEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".filter-btn");
        if (!btn) return;
        filtersEl.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderProducts(btn.dataset.filter);
      });
    }
  }

  // Cases (normalized root path + fallback image on error)
  const casesEl = document.getElementById("cases-grid");
  const fallbackCaseImg = "/assets/case-containers-01.png";
  if (casesEl && data.cases && Array.isArray(data.cases.items)) {
    casesEl.innerHTML = data.cases.items
      .map((c) => {
        const imgSrc = escapeHtml(resolveAssetSrc(c.img));
        return `
        <article class="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
          <div class="aspect-[16/10] bg-slate-100 overflow-hidden">
            <img src="${imgSrc}" alt="${escapeHtml(c.title)}" class="w-full h-full object-cover" decoding="async" onerror="if(this.dataset.fb){return;}this.dataset.fb='1';this.src='${escapeHtml(fallbackCaseImg)}';" />
          </div>
          <div class="p-6">
            <span class="text-xs font-bold uppercase tracking-wider text-[#00B86B]">${escapeHtml(c.tag)}</span>
            <h3 class="text-lg font-bold text-slate-900 mt-1 mb-2">${escapeHtml(c.title)}</h3>
            <p class="text-sm text-slate-600">${escapeHtml(c.desc)}</p>
          </div>
        </article>`;
      })
      .join("");
  }

  // Hubs
  const hubsEl = document.getElementById("network-hubs");
  if (hubsEl && data.cases && Array.isArray(data.cases.hubs)) {
    hubsEl.innerHTML = data.cases.hubs
      .map(
        (h) =>
          `<span class="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700">${escapeHtml(h)}</span>`
      )
      .join("");
  }

  // Capacity select
  const capEl = document.getElementById("field-capacity");
  if (capEl && data.inquiry && data.inquiry.form && Array.isArray(data.inquiry.form.capacityOptions)) {
    capEl.innerHTML = data.inquiry.form.capacityOptions
      .map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`)
      .join("");
  }

  // 37-language dropdown (NO index.html) + scroll protection
  const langToggleBtn = document.getElementById("lang-toggle-btn");
  const langMenu = document.getElementById("lang-dropdown-menu");
  const langLabel = document.getElementById("current-lang-label");
  if (langLabel && currentLangObj) {
    langLabel.textContent = `${currentLangObj.flag} ${String(currentLangObj.code || "").toUpperCase()}`;
  }
  if (langMenu) {
    langMenu.style.maxHeight = "360px";
    langMenu.style.overflowY = "auto";
    langMenu.style.overscrollBehavior = "contain";
    langMenu.innerHTML = languages
      .map(
        (l) =>
          `<a href="${domain}/${encodeURIComponent(l.code)}" hreflang="${escapeHtml(l.code)}" class="flex items-center justify-between px-3.5 py-2 text-sm rounded-lg ${l.code === CURRENT_LANG ? "bg-blue-50 text-[#0057E7] font-semibold" : "text-slate-700 hover:bg-slate-100"}"><span class="flex items-center gap-2"><span>${escapeHtml(l.flag)}</span><span>${escapeHtml(l.native)}</span></span><span class="text-[11px] uppercase text-slate-400">${escapeHtml(l.code)}</span></a>`
      )
      .join("");
  }
  if (langToggleBtn && langMenu && !langToggleBtn.dataset.bound) {
    langToggleBtn.dataset.bound = "1";
    langToggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      langMenu.classList.toggle("hidden");
      if (!langMenu.classList.contains("hidden")) {
        langMenu.style.maxHeight = "360px";
        langMenu.style.overflowY = "auto";
      }
    });
    langMenu.addEventListener("click", (e) => e.stopPropagation());
    if (!document.body.dataset.konjaLangDocBound) {
      document.body.dataset.konjaLangDocBound = "1";
      document.addEventListener("click", () => {
        const menu = document.getElementById("lang-dropdown-menu");
        if (menu) menu.classList.add("hidden");
      });
    }
  }

  // Mobile navigation
  const mobileBtn = document.getElementById("mobile-menu-btn");
  const mobileNav = document.getElementById("mobile-nav");
  if (mobileBtn && mobileNav && !mobileBtn.dataset.bound) {
    mobileBtn.dataset.bound = "1";
    mobileBtn.addEventListener("click", () => mobileNav.classList.toggle("hidden"));
    mobileNav.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => mobileNav.classList.add("hidden"))
    );
  }

  // Formspree AJAX submission
  const form = document.getElementById("b2b-inquiry-form");
  const submitBtn = document.getElementById("form-submit-btn");
  const feedback = document.getElementById("form-feedback");
  if (form && !form.dataset.bound) {
    form.dataset.bound = "1";
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (feedback) feedback.className = "hidden mt-4 p-4 rounded-xl text-sm";
      const hp = form.querySelector('input[name="_gotcha"]');
      if (hp && hp.value.trim() !== "") return;
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const formI18n = (data.inquiry && data.inquiry.form) || {};
      const originalBtnText = submitBtn ? submitBtn.textContent : "Submit";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = formI18n.submitting || "Sending...";
      }
      try {
        const res = await fetch(form.action, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" }
        });
        if (!res.ok) throw new Error("Failed");
        form.reset();
        if (feedback) {
          feedback.className = "mt-4 p-4 rounded-xl text-sm bg-emerald-50 border border-emerald-200 text-emerald-800";
          feedback.innerHTML = `<strong>${escapeHtml(formI18n.successTitle || "Inquiry Received")}</strong><br>${escapeHtml(formI18n.successText || "")}`;
        }
      } catch (_err) {
        if (feedback) {
          feedback.className = "mt-4 p-4 rounded-xl text-sm bg-red-50 border border-red-200 text-red-800";
          feedback.innerHTML = `<strong>${escapeHtml(formI18n.errorTitle || "Submission Failed")}</strong><br>${escapeHtml(formI18n.errorText || "")}`;
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = formI18n.submit || originalBtnText;
        }
      }
    });
  }

  // Footer related landing page links
  const relatedEl = document.getElementById("footer-related-links");
  const relatedTitleEl = document.querySelector('[data-i18n="footer.relatedTitle"]');
  const sharedLinks = window.KONJA_SHARED_LINKS && (
    window.KONJA_SHARED_LINKS[CURRENT_LANG] || window.KONJA_SHARED_LINKS.en
  );
  if (relatedTitleEl && sharedLinks && sharedLinks.title) {
    relatedTitleEl.textContent = sharedLinks.title;
  }
  if (relatedEl && sharedLinks && Array.isArray(sharedLinks.items)) {
    relatedEl.innerHTML = sharedLinks.items
      .map((item) => {
        const href = escapeHtml(sanitizeUrl(item.href));
        const label = escapeHtml(item.label);
        return `<a href="${href}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-600 text-xs text-slate-300 hover:text-white transition-colors">${label}</a>`;
      })
      .join("");
  }


  // KONJA global interaction layer: scroll ambience, reveal, card spotlight.
  (function initKonjaInteractions() {
    if (!document.body || document.body.dataset.kjInteractionsReady) return;
    document.body.dataset.kjInteractionsReady = "1";

    const progress = document.createElement("div");
    progress.id = "kj-scroll-progress";
    progress.setAttribute("aria-hidden", "true");
    document.body.appendChild(progress);

    const header = document.querySelector("header");
    let ticking = false;
    const updateScrollState = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      document.documentElement.style.setProperty("--kj-scroll", ratio.toFixed(4));
      document.documentElement.style.setProperty("--kj-progress", ratio.toFixed(4));
      if (header) header.classList.toggle("kj-header-scrolled", window.scrollY > 12);
      ticking = false;
    };
    const requestScrollUpdate = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScrollState);
      }
    };
    window.addEventListener("scroll", requestScrollUpdate, { passive: true });
    window.addEventListener("resize", requestScrollUpdate, { passive: true });
    updateScrollState();

    const cards = document.querySelectorAll(
      "#hero-stats > div, #about-values > div, #history-grid > div, #product-grid > article, #cases-grid > article"
    );
    cards.forEach((card) => card.classList.add("kj-spotlight"));

    if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      document.addEventListener("pointermove", (event) => {
        const card = event.target.closest && event.target.closest(".kj-spotlight");
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--kj-pointer-x", `${event.clientX - rect.left}px`);
        card.style.setProperty("--kj-pointer-y", `${event.clientY - rect.top}px`);
      }, { passive: true });
    }

    const revealTargets = document.querySelectorAll(
      "#about-values > div, #history-grid > div, #product-grid > article, #cases-grid > article, #inquiry form"
    );
    if ("IntersectionObserver" in window &&
        !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("kj-visible");
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
      revealTargets.forEach((el) => {
        el.classList.add("kj-reveal");
        observer.observe(el);
      });
    }
  })();

})();
