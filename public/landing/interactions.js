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

  // Searchable guides
  const guideInput = one("#guide-search");
  const guideCount = one("#guide-count");
  const guideEmpty = one("#guide-empty");
  const guideCards = all(".guide-card");

  function filterGuides() {
    if (!guideInput || !guideCount || !guideEmpty) return;
    const term = guideInput.value.trim().toLowerCase();
    let visible = 0;
    guideCards.forEach((item) => {
      const haystack = `${item.textContent} ${item.dataset.guide || ""}`.toLowerCase();
      const textMatch = !term || haystack.includes(term);
      const savedMatch = !showSavedOnly || saved.has(item.id);
      const match = textMatch && savedMatch;
      item.hidden = !match;
      if (match) visible += 1;
    });
    guideCount.textContent = `${visible} ${visible === 1 ? "guide" : "guides"}`;
    guideEmpty.hidden = visible !== 0;
  }
  guideInput?.addEventListener("input", filterGuides);
  filterGuides();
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

  // Sticky compact nav and back to top (scroll progress is lesson-only)
  const nav = one("#landing-nav");
  const backToTop = one("#back-to-top");
  function onScroll() {
    nav?.classList.toggle("scrolled", window.scrollY > 24);
    backToTop?.toggleAttribute("hidden", window.scrollY < 600);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  backToTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  // Animated stat counters
  function animateCounter(element) {
    if (element.dataset.counted === "true") return;
    element.dataset.counted = "true";
    const target = Number(element.dataset.count || "0");
    const suffix = element.dataset.suffix || "";
    const start = performance.now();
    const duration = 900;
    const tick = (now) => {
      const ratio = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - ratio, 3);
      element.textContent = `${Math.round(target * eased)}${suffix}`;
      if (ratio < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  const counters = all("[data-count]");
  if ("IntersectionObserver" in window) {
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      });
    }, { threshold: 0.4 });
    counters.forEach((counter) => counterObserver.observe(counter));
  } else {
    counters.forEach(animateCounter);
  }

  // Testimonial rotator
  const rotator = one("#quote-rotator");
  const quoteItems = all("[data-quote]", rotator || document);
  const quoteDots = all("i", one("#quote-dots", rotator || document) || document);
  let quoteIndex = 0;
  let quoteTimer;

  function showQuote(index) {
    if (quoteItems.length === 0) return;
    quoteIndex = (index + quoteItems.length) % quoteItems.length;
    quoteItems.forEach((item, itemIndex) => {
      const active = itemIndex === quoteIndex;
      item.classList.toggle("active", active);
      item.toggleAttribute("hidden", !active);
    });
    quoteDots.forEach((dot, dotIndex) => dot.classList.toggle("active", dotIndex === quoteIndex));
  }
  function startQuotes() {
    window.clearInterval(quoteTimer);
    if (quoteItems.length > 1) quoteTimer = window.setInterval(() => showQuote(quoteIndex + 1), 6000);
  }
  one("[data-quote-prev]", rotator || document)?.addEventListener("click", () => {
    showQuote(quoteIndex - 1);
    startQuotes();
  });
  one("[data-quote-next]", rotator || document)?.addEventListener("click", () => {
    showQuote(quoteIndex + 1);
    startQuotes();
  });
  rotator?.addEventListener("mouseenter", () => window.clearInterval(quoteTimer));
  rotator?.addEventListener("mouseleave", startQuotes);
  startQuotes();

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
