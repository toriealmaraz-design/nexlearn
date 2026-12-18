(() => {
  "use strict";

  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  // Reveal fallback in case the WebGL module (loaded from a CDN) fails.
  window.setTimeout(() => {
    all("[data-reveal]:not(.in)").forEach((element) => element.classList.add("in"));
  }, 1500);

  // Small transient notification
  const toast = one("#toast");
  let toastTimer;
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.removeAttribute("hidden");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.setAttribute("hidden", ""), 2200);
  }

  function readSet(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      return new Set(Array.isArray(value) ? value : []);
    } catch {
      return new Set();
    }
  }

  function writeSet(key, set) {
    try {
      localStorage.setItem(key, JSON.stringify(Array.from(set)));
    } catch {
      /* Storage may be unavailable. */
    }
  }

  // Mobile navigation
  const menuToggle = one("#landing-menu-toggle");
  const mobileNav = one("#landing-mobile-nav");

  function setMenu(open) {
    if (!menuToggle || !mobileNav) return;
    mobileNav.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
  }

  menuToggle?.addEventListener("click", () => setMenu(mobileNav?.hidden !== false));
  mobileNav?.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) setMenu(false);
  });

  // Bookmarks
  const bookmarkKey = "tld-bookmarked-guides";
  const saved = readSet(bookmarkKey);
  const savedOnly = one("#saved-only");
  let showSavedOnly = false;

  function paintBookmarks() {
    all("[data-bookmark]").forEach((button) => {
      const active = saved.has(button.dataset.bookmark);
      button.setAttribute("aria-pressed", String(active));
      button.textContent = active ? "★" : "☆";
    });
    if (savedOnly) {
      savedOnly.setAttribute("aria-pressed", String(showSavedOnly));
      savedOnly.textContent = showSavedOnly ? "★ Saved only" : "☆ Saved only";
    }
  }

  all("[data-bookmark]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.bookmark;
      if (saved.has(id)) saved.delete(id);
      else saved.add(id);
      writeSet(bookmarkKey, saved);
      paintBookmarks();
      filterGuides();
    });
  });

  function toggleSavedOnly() {
    showSavedOnly = !showSavedOnly;
    paintBookmarks();
    filterGuides();
  }
  savedOnly?.addEventListener("click", toggleSavedOnly);

  // Searchable guides and FAQ
  function wireSearch(inputSelector, countSelector, emptySelector, itemSelector, label, isGuide) {
    const input = one(inputSelector);
    const count = one(countSelector);
    const empty = one(emptySelector);
    const items = all(itemSelector);
    if (!input || !count || !empty) return () => {};

    function filter() {
      const term = input.value.trim().toLowerCase();
      let visible = 0;
      items.forEach((item) => {
        const haystack = `${item.textContent} ${item.dataset.guide || item.dataset.faq || ""}`.toLowerCase();
        const textMatch = !term || haystack.includes(term);
        const savedMatch = !isGuide || !showSavedOnly || saved.has(item.id);
        const match = textMatch && savedMatch;
        item.hidden = !match;
        if (match) visible += 1;
      });
      count.textContent = `${visible} ${label}${visible === 1 ? "" : "s"}`;
      empty.hidden = visible !== 0;
    }

    input.addEventListener("input", filter);
    filter();
    return filter;
  }

  const filterGuides = wireSearch("#guide-search", "#guide-count", "#guide-empty", ".guide-card", "guide", true);
  wireSearch("#faq-search", "#faq-count", "#faq-empty", ".faq-item", "question", false);
  paintBookmarks();

  // Shareable links
  all("[data-share]").forEach((button) => {
    button.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      const url = `${location.origin}${location.pathname}#${button.dataset.share}`;
      try {
        await navigator.clipboard.writeText(url);
        showToast("Link copied to clipboard");
      } catch {
        showToast("Couldn't copy — use the address bar");
      }
    });
  });

  // Curriculum progress
  const progressKey = "tld-curriculum-progress";
  const progressCount = one("#progress-count");
  const progressFill = one("#progress-fill");
  const completionBadge = one("#completion-badge");
  const moduleBoxes = all("[data-module]");
  const completed = readSet(progressKey);

  function paintProgress() {
    const count = completed.size;
    if (progressCount) progressCount.textContent = `${count} / ${moduleBoxes.length} modules`;
    if (progressFill) progressFill.style.width = `${moduleBoxes.length ? (count / moduleBoxes.length) * 100 : 0}%`;
    completionBadge?.toggleAttribute("hidden", count !== moduleBoxes.length);
  }

  moduleBoxes.forEach((box) => {
    box.checked = completed.has(box.dataset.module);
    box.addEventListener("change", () => {
      if (box.checked) completed.add(box.dataset.module);
      else completed.delete(box.dataset.module);
      writeSet(progressKey, completed);
      paintProgress();
    });
  });
  paintProgress();

  // Cookie consent
  const cookieKey = "tld-cookie-choice";
  const cookieBanner = one("#cookie-banner");
  const setCookieVisible = (visible) => cookieBanner?.toggleAttribute("hidden", !visible);

  try {
    if (!localStorage.getItem(cookieKey)) setCookieVisible(true);
  } catch {
    setCookieVisible(true);
  }

  all("[data-cookie]").forEach((button) => {
    button.addEventListener("click", () => {
      try {
        localStorage.setItem(cookieKey, button.dataset.cookie || "");
      } catch {
        /* Ignore storage failures. */
      }
      setCookieVisible(false);
    });
  });
  one("#cookie-preferences")?.addEventListener("click", () => setCookieVisible(true));

  // Newsletter signup (demo-only, stored locally)
  const newsletter = one("#newsletter-form");
  newsletter?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = one("#newsletter-email", newsletter);
    const note = one("#newsletter-note", newsletter);
    const email = input?.value.trim();
    if (!email) return;
    try {
      localStorage.setItem("tld-newsletter-email", email);
    } catch {
      /* Ignore storage failures. */
    }
    if (note) note.textContent = "You're on the list in this browser. No spam, ever.";
    newsletter.reset();
    showToast("Thanks — you're on the list");
  });

  // Donation dialog
  const donateModal = one("#donate-modal");
  const donateNote = one("#donate-note");
  const customAmount = one("#donate-custom");
  let chosenAmount = "";

  function openDonate() {
    donateNote?.setAttribute("hidden", "");
    donateModal?.removeAttribute("hidden");
    document.body.style.overflow = "hidden";
    one(".amount", donateModal || document)?.focus();
  }

  function closeDonate() {
    if (!donateModal || donateModal.hidden) return;
    donateModal.setAttribute("hidden", "");
    document.body.style.overflow = "";
  }

  all("[data-open-donate]").forEach((button) => button.addEventListener("click", openDonate));
  all("[data-close-donate]").forEach((button) => button.addEventListener("click", closeDonate));
  all(".amount", donateModal || document).forEach((button) => {
    button.addEventListener("click", () => {
      chosenAmount = button.dataset.amount || "";
      if (customAmount) customAmount.value = "";
      all(".amount", donateModal || document).forEach((other) => other.classList.toggle("selected", other === button));
      donateNote?.removeAttribute("hidden");
    });
  });
  customAmount?.addEventListener("input", () => {
    chosenAmount = customAmount.value.trim();
    all(".amount", donateModal || document).forEach((other) => other.classList.remove("selected"));
  });
  one("#donate-continue")?.addEventListener("click", () => {
    if (!chosenAmount) {
      customAmount?.focus();
      return;
    }
    if (donateNote) {
      donateNote.textContent = `Thanks for considering ${chosenAmount} — payments aren't connected in this demo.`;
      donateNote.removeAttribute("hidden");
    }
  });

  // Keyboard shortcuts dialog
  const shortcuts = one("#shortcuts-dialog");
  const setShortcuts = (open) => shortcuts?.toggleAttribute("hidden", !open);
  all("[data-open-shortcuts]").forEach((button) => button.addEventListener("click", () => setShortcuts(true)));
  all("[data-close-shortcuts]").forEach((button) => button.addEventListener("click", () => setShortcuts(false)));

  // Scroll progress + back to top
  const scrollFill = one("#scroll-progress-fill");
  const backToTop = one("#back-to-top");
  function onScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const percent = max > 0 ? (window.scrollY / max) * 100 : 0;
    if (scrollFill) scrollFill.style.width = `${percent}%`;
    backToTop?.toggleAttribute("hidden", window.scrollY < 600);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();
  backToTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setMenu(false);
      closeDonate();
      setShortcuts(false);
      return;
    }
    const target = event.target;
    const typing = /^(input|textarea|select)$/i.test(target.tagName || "") || target.isContentEditable;
    if (typing || event.metaKey || event.ctrlKey || event.altKey) return;

    if (event.key === "/") {
      event.preventDefault();
      const search = one("#guide-search");
      search?.scrollIntoView({ block: "center" });
      search?.focus();
    } else if (event.key.toLowerCase() === "b") {
      toggleSavedOnly();
      showToast(showSavedOnly ? "Showing saved guides" : "Showing all guides");
    } else if (event.key === "?") {
      setShortcuts(shortcuts?.hidden !== false);
    }
  });
})();
