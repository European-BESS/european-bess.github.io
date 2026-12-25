(function () {
  const CURRENT_LANG = document.documentElement.dataset.lang || "en";
  const languages = window.KONJA_LANGUAGES || [];
  const currentLangObj = languages.find((l) => l.code === CURRENT_LANG) || languages[0];
  const data = (window.I18N_DATA && window.I18N_DATA[CURRENT_LANG]) || window.I18N_DATA.en;
  const domain = window.KONJA_DOMAIN || "https://konjabess.com";

  const dir = (data && data.dir) || (currentLangObj && currentLangObj.dir) || "ltr";
  document.documentElement.setAttribute("dir", dir);
  document.documentElement.setAttribute("lang", CURRENT_LANG);

  if (data.seo) {
    // document.title = data.seo.title; // Disabled so HTML <title> is preserved
    const setMeta = (sel, attr, val) => {
      const el = document.querySelector(sel);
      if (el && val) el.setAttribute(attr, val);
    };
    setMeta('meta[name="description"]', "content", data.seo.description);
    setMeta('meta[name="keywords"]', "content", data.seo.keywords);
    setMeta('meta[property="og:title"]', "content", data.seo.title);
    setMeta('meta[property="og:description"]', "content", data.seo.description);
  }

  if (!document.querySelector('link[rel="alternate"][hreflang]')) {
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
    path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);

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
  if (statsEl && Array.isArray(data.hero.stats)) {
    statsEl.innerHTML = data.hero.stats
      .map((s) => `<div class="bg-white/90 border border-slate-200 rounded-xl p-4 shadow-sm"><div class="text-2xl font-extrabold text-slate-900">${s.value}</div><div class="text-xs text-slate-600 mt-1">${s.label}</div></div>`)
      .join("");
  }

  // Values
  const valuesEl = document.getElementById("about-values");
  if (valuesEl && Array.isArray(data.about.values)) {
    valuesEl.innerHTML = data.about.values
      .map((v) => `<div class="bg-slate-50 border border-slate-200 rounded-2xl p-6"><h3 class="text-base font-bold text-slate-900 mb-2">${v.title}</h3><p class="text-sm text-slate-600 leading-relaxed">${v.text}</p></div>`)
      .join("");
  }

  // Cert badges & partners
  const certsEl = document.getElementById("cert-badges");
  if (certsEl && Array.isArray(data.about.certBadges)) {
    certsEl.innerHTML = data.about.certBadges
      .map((b) => `<span class="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-semibold">${b}</span>`)
      .join("");
  }
  const partnersEl = document.getElementById("partners-line");
  if (partnersEl && data.about.partners) partnersEl.textContent = data.about.partners;

  // Milestones
  const histEl = document.getElementById("history-grid");
  if (histEl && Array.isArray(data.history.milestones)) {
    histEl.innerHTML = data.history.milestones
      .map((m) => `<div class="bg-white border border-slate-200 rounded-xl p-5"><div class="text-sm font-extrabold text-[#0057E7] mb-1">${m.year}</div><p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${m.text}</p></div>`)
      .join("");
  }

  // Products
  const filtersEl = document.getElementById("product-filters");
  const gridEl = document.getElementById("product-grid");
  function renderProducts(filter) {
    if (!gridEl) return;
    const items = (data.products.items || []).filter((p) => filter === "all" || p.category === filter);
    gridEl.innerHTML = items
      .map((p) => `
        <article class="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div>
            <div class="flex items-center justify-between gap-2 mb-3">
              <span class="text-xs font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700">${p.model}</span>
              <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full ${p.category === "container" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-[#0057E7]"}">${p.cooling}</span>
            </div>
            <h3 class="text-lg font-bold text-slate-900 mb-4">${p.title}</h3>
          </div>
          <div>
            <ul class="space-y-1.5 pt-4 border-t border-slate-100 mb-5">
              ${p.specs.map((sp) => `<li class="flex items-start gap-2 text-xs sm:text-sm text-slate-700"><span class="w-1.5 h-1.5 rounded-full bg-[#00B86B] mt-2 shrink-0"></span><span>${sp}</span></li>`).join("")}
            </ul>
            <a href="#inquiry" class="inline-flex items-center justify-center w-full py-2.5 rounded-xl bg-slate-900 hover:bg-[#0057E7] text-white text-xs sm:text-sm font-semibold transition-colors">${data.nav.cta} →</a>
          </div>
        </article>`)
      .join("");
  }
  if (filtersEl) {
    const keys = ["all", "cabinet", "container"];
    filtersEl.innerHTML = keys.map((k, i) => `<button type="button" data-filter="${k}" class="filter-btn px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 text-slate-700 ${i === 0 ? "active" : ""}">${data.products.filters[k]}</button>`).join("");
    renderProducts("all");
    filtersEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-btn");
      if (!btn) return;
      filtersEl.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderProducts(btn.dataset.filter);
    });
  }

  // Cases
  const casesEl = document.getElementById("cases-grid");
  if (casesEl && Array.isArray(data.cases.items)) {
    casesEl.innerHTML = data.cases.items
      .map((c) => `
        <article class="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
          <div class="aspect-[16/10] bg-slate-100 overflow-hidden"><img src="${c.img}" alt="${c.title}" class="w-full h-full object-cover" loading="lazy" /></div>
          <div class="p-6"><span class="text-xs font-bold uppercase tracking-wider text-[#00B86B]">${c.tag}</span><h3 class="text-lg font-bold text-slate-900 mt-1 mb-2">${c.title}</h3><p class="text-sm text-slate-600">${c.desc}</p></div>
        </article>`)
      .join("");
  }

  // Hubs
  const hubsEl = document.getElementById("network-hubs");
  if (hubsEl && Array.isArray(data.cases.hubs)) {
    hubsEl.innerHTML = data.cases.hubs.map((h) => `<span class="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700">${h}</span>`).join("");
  }

  // Capacity select
  const capEl = document.getElementById("field-capacity");
  if (capEl && Array.isArray(data.inquiry.form.capacityOptions)) {
    capEl.innerHTML = data.inquiry.form.capacityOptions.map((o) => `<option value="${o}">${o}</option>`).join("");
  }

  // 37-language dropdown (NO index.html)
  const langToggleBtn = document.getElementById("lang-toggle-btn");
  const langMenu = document.getElementById("lang-dropdown-menu");
  const langLabel = document.getElementById("current-lang-label");
  if (langLabel && currentLangObj) langLabel.textContent = `${currentLangObj.flag} ${currentLangObj.code.toUpperCase()}`;
  if (langMenu) {
    langMenu.innerHTML = languages
      .map((l) => `<a href="${domain}/${l.code}" hreflang="${l.code}" class="flex items-center justify-between px-3.5 py-2 text-sm rounded-lg ${l.code === CURRENT_LANG ? "bg-blue-50 text-[#0057E7] font-semibold" : "text-slate-700 hover:bg-slate-100"}"><span class="flex items-center gap-2"><span>${l.flag}</span><span>${l.native}</span></span><span class="text-[11px] uppercase text-slate-400">${l.code}</span></a>`)
      .join("");
  }
  if (langToggleBtn && langMenu) {
    langToggleBtn.addEventListener("click", (e) => { e.stopPropagation(); langMenu.classList.toggle("hidden"); });
    document.addEventListener("click", () => langMenu.classList.add("hidden"));
    langMenu.addEventListener("click", (e) => e.stopPropagation());
  }

  // Mobile nav
  const mobileBtn = document.getElementById("mobile-menu-btn");
  const mobileNav = document.getElementById("mobile-nav");
  if (mobileBtn && mobileNav) {
    mobileBtn.addEventListener("click", () => mobileNav.classList.toggle("hidden"));
    mobileNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => mobileNav.classList.add("hidden")));
  }

  // Formspree AJAX
  const form = document.getElementById("b2b-inquiry-form");
  const submitBtn = document.getElementById("form-submit-btn");
  const feedback = document.getElementById("form-feedback");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      feedback.className = "hidden mt-4 p-4 rounded-xl text-sm";
      const hp = form.querySelector('input[name="_gotcha"]');
      if (hp && hp.value.trim() !== "") return;
      if (!form.checkValidity()) { form.reportValidity(); return; }
      submitBtn.disabled = true;
      submitBtn.textContent = data.inquiry.form.submitting;
      try {
        const res = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error("Failed");
        form.reset();
        feedback.className = "mt-4 p-4 rounded-xl text-sm bg-emerald-50 border border-emerald-200 text-emerald-800";
        feedback.innerHTML = `<strong>${data.inquiry.form.successTitle}</strong><br>${data.inquiry.form.successText}`;
      } catch {
        feedback.className = "mt-4 p-4 rounded-xl text-sm bg-red-50 border border-red-200 text-red-800";
        feedback.innerHTML = `<strong>${data.inquiry.form.errorTitle}</strong><br>${data.inquiry.form.errorText}`;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = data.inquiry.form.submit;
      }
    });
  }

  // Footer custom landing page links (centralized via /shared/links.js)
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
      .map((item) => `<a href="${item.href}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-600 text-xs text-slate-300 hover:text-white transition-colors">${item.label}</a>`)
      .join("");
  }
})();
