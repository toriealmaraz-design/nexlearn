(() => {
  "use strict";

  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  // Reveal fallback in case the WebGL module (loaded from a CDN) fails.
  window.setTimeout(() => {
    all("[data-reveal]:not(.in)").forEach((element) => element.classList.add("in"));
  }, 1500);

  // Mobile navigation
  const menuToggle = one("#landing-menu-toggle");
  const mobileNav = one("#landing-mobile-nav");

  function setMenu(open) {
    if (!menuToggle || !mobileNav) return;
    mobileNav.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
  }

  menuToggle?.addEventListener("click", () => {
    setMenu(mobileNav?.hidden !== false);
  });
  mobileNav?.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });

  // Search helper
  function wireSearch(inputSelector, countSelector, emptySelector, itemSelector, label) {
    const input = one(inputSelector);
    const count = one(countSelector);
    const empty = one(emptySelector);
    const items = all(itemSelector);
    if (!input || !count || !empty) return;

    function filter() {
      const term = input.value.trim().toLowerCase();
      let visible = 0;
      items.forEach((item) => {
        const haystack = `${item.textContent} ${item.dataset.guide || item.dataset.faq || ""}`.toLowerCase();
        const match = !term || haystack.includes(term);
        item.hidden = !match;
        if (match) visible += 1;
      });
      count.textContent = `${visible} ${label}${visible === 1 ? "" : "s"}`;
      empty.hidden = visible !== 0;
    }

    input.addEventListener("input", filter);
    filter();
  }

  wireSearch("#guide-search", "#guide-count", "#guide-empty", ".guide-card", "guide");
  wireSearch("#faq-search", "#faq-count", "#faq-empty", ".faq-item", "question");

  // Curriculum progress
  const progressKey = "tld-curriculum-progress";
  const progressCount = one("#progress-count");
  const progressFill = one("#progress-fill");
  const moduleBoxes = all("[data-module]");

  function readProgress() {
    try {
      const stored = JSON.parse(localStorage.getItem(progressKey) || "[]");
      return new Set(Array.isArray(stored) ? stored : []);
    } catch {
      return new Set();
    }
  }

  let completed = readProgress();

  function paintProgress() {
    const count = completed.size;
    if (progressCount) progressCount.textContent = `${count} / ${moduleBoxes.length} modules`;
    if (progressFill) progressFill.style.width = `${moduleBoxes.length ? (count / moduleBoxes.length) * 100 : 0}%`;
  }

  moduleBoxes.forEach((box) => {
    box.checked = completed.has(box.dataset.module);
    box.addEventListener("change", () => {
      if (box.checked) completed.add(box.dataset.module);
      else completed.delete(box.dataset.module);
      try {
        localStorage.setItem(progressKey, JSON.stringify(Array.from(completed)));
      } catch {
        /* Storage may be unavailable. */
      }
      paintProgress();
    });
  });
  paintProgress();

  // Cookie consent
  const cookieKey = "tld-cookie-choice";
  const cookieBanner = one("#cookie-banner");

  function setCookieVisible(visible) {
    cookieBanner?.toggleAttribute("hidden", !visible);
  }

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

  // Back to top
  const backToTop = one("#back-to-top");
  const onScroll = () => {
    backToTop?.toggleAttribute("hidden", window.scrollY < 600);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  backToTop?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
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
      all(".amount", donateModal || document).forEach((other) => {
        other.classList.toggle("selected", other === button);
      });
      donateNote?.removeAttribute("hidden");
    });
  });

  customAmount?.addEventListener("input", () => {
    chosenAmount = customAmount.value.trim();
    all(".amount", donateModal || document).forEach((other) => other.classList.remove("selected"));
  });

  one("#donate-continue")?.addEventListener("click", () => {
    if (!chosenAmount) {
      if (customAmount) customAmount.focus();
      return;
    }
    if (donateNote) {
      donateNote.textContent = `Thanks for considering ${chosenAmount} — payments aren't connected in this demo.`;
      donateNote.removeAttribute("hidden");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeDonate();
  });
})();
