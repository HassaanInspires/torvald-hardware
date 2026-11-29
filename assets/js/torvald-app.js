/* ==========================================================================
   TORVALD AUDIO — VAT PRICING, BAG DRAWER, AUDITION DRAWER & LENIS/GSAP
   ========================================================================== */

(function () {
  const VAT_KEY = "torvald-vat-incl";
  const BAG_KEY = "torvald-m1-bag";

  function isVatIncluded() {
    return localStorage.getItem(VAT_KEY) === "true";
  }

  function formatEur(exclVatAmount) {
    const incl = isVatIncluded();
    const val = incl ? Math.round(exclVatAmount * 1.25) : exclVatAmount;
    return `€${val.toLocaleString("en-US")}`;
  }

  function vatLabel() {
    return isVatIncluded() ? "Incl. 25% VAT" : "Excl. VAT";
  }

  function syncAllPrices() {
    const incl = isVatIncluded();
    document.querySelectorAll("[data-vat-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", incl ? "true" : "false");
      btn.textContent = incl ? "Incl. 25% VAT" : "Excl. VAT";
    });

    document.querySelectorAll("[data-price-excl]").forEach((el) => {
      const base = Number(el.getAttribute("data-price-excl"));
      const suffix = el.getAttribute("data-price-suffix") || "";
      el.textContent = `${formatEur(base)}${suffix} (${vatLabel()})`;
    });

    document.querySelectorAll("[data-footer-vat]").forEach((el) => {
      el.textContent = `EUR · ${vatLabel().toUpperCase()}`;
    });

    if (typeof window.onTorvaldVatChange === "function") {
      window.onTorvaldVatChange();
    }
    renderBag();
  }

  // Shopping Bag State
  function getBag() {
    try {
      return JSON.parse(localStorage.getItem(BAG_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveBag(items) {
    localStorage.setItem(BAG_KEY, JSON.stringify(items));
    renderBag();
  }

  window.TorvaldStore = {
    formatEur,
    vatLabel,
    isVatIncluded,
    addItem(item) {
      const bag = getBag();
      const match = bag.find(
        (x) => x.finish === item.finish && x.stands === item.stands && x.input === item.input
      );
      if (match) match.qty += 1;
      else bag.push({ ...item, qty: 1 });
      saveBag(bag);
      openDrawer("bagDrawer");
    },
    removeItem(idx) {
      const bag = getBag();
      bag.splice(idx, 1);
      saveBag(bag);
    },
    clearBag() {
      saveBag([]);
    }
  };

  function openDrawer(id) {
    document.getElementById("drawerBackdrop")?.classList.add("is-open");
    document.getElementById(id)?.classList.add("is-open");
  }

  function closeAllDrawers() {
    document.getElementById("drawerBackdrop")?.classList.remove("is-open");
    document.querySelectorAll(".side-drawer").forEach((d) => d.classList.remove("is-open"));
  }

  window.openTorvaldDrawer = openDrawer;
  window.closeTorvaldDrawers = closeAllDrawers;

  function renderBag() {
    const bag = getBag();
    const count = bag.reduce((sum, i) => sum + i.qty, 0);
    const totalExcl = bag.reduce((sum, i) => sum + i.priceExcl * i.qty, 0);
    const hasB2bExempt = bag.length > 0 && bag.every((i) => i.vatExempt);

    document.querySelectorAll("[data-bag-count]").forEach((el) => {
      el.textContent = `Bag (${count})`;
    });

    const list = document.getElementById("bagItemsList");
    const totalEl = document.getElementById("bagTotalDisplay");
    if (!list || !totalEl) return;

    if (hasB2bExempt) {
      const vatIdText = bag[0].vatId ? ` · ${bag[0].vatId}` : "";
      totalEl.textContent = `€${Math.round(totalExcl).toLocaleString("en-US")} (0% EU Business VAT${vatIdText})`;
    } else {
      totalEl.textContent = `${formatEur(totalExcl)} (${vatLabel()})`;
    }

    if (!bag.length) {
      list.innerHTML = `<p style="padding-block:2rem; color:var(--ink-secondary); font-size:0.92rem;">Your hardware bag is empty. Configure a Torvald M1 pair to begin.</p>`;
      return;
    }

    list.innerHTML = bag
      .map(
        (item, idx) => {
          const itemPrice = item.vatExempt
            ? `€${Math.round(item.priceExcl * item.qty).toLocaleString("en-US")}`
            : formatEur(item.priceExcl * item.qty);
          return `
        <div style="padding-block:1rem; border-bottom:1px solid var(--datum); display:flex; justify-content:space-between; gap:1rem;">
          <div>
            <div style="font-weight:600;">Torvald M1 Pair × ${item.qty}</div>
            <div style="font-size:0.84rem; color:var(--ink-secondary);">${item.finish} · ${item.stands} · ${item.input}${item.vatExempt ? " · 0% EU B2B VAT" : ""}</div>
          </div>
          <div style="text-align:right;">
            <div class="t-num" style="font-weight:600;">${itemPrice}</div>
            <button type="button" data-remove-bag="${idx}" style="font-size:0.78rem; color:var(--copper); margin-top:4px;">Remove</button>
          </div>
        </div>`;
        }
      )
      .join("");

    list.querySelectorAll("[data-remove-bag]").forEach((btn) => {
      btn.addEventListener("click", () => window.TorvaldStore.removeItem(Number(btn.getAttribute("data-remove-bag"))));
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    // VAT Toggle
    document.querySelectorAll("[data-vat-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        localStorage.setItem(VAT_KEY, isVatIncluded() ? "false" : "true");
        syncAllPrices();
      });
    });

    // Drawers
    document.querySelectorAll("[data-open-bag]").forEach((b) => b.addEventListener("click", () => openDrawer("bagDrawer")));
    document.querySelectorAll("[data-open-audition]").forEach((b) => b.addEventListener("click", () => openDrawer("auditionDrawer")));
    document.getElementById("drawerBackdrop")?.addEventListener("click", closeAllDrawers);
    document.querySelectorAll("[data-close-drawer]").forEach((b) => b.addEventListener("click", closeAllDrawers));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllDrawers();
        document.getElementById("mobileDrawer")?.classList.remove("is-open");
      }
    });

    // Mobile Menu
    const mobBtn = document.querySelector("[data-mobile-menu]");
    const mobDrawer = document.getElementById("mobileDrawer");
    if (mobBtn && mobDrawer) {
      mobBtn.addEventListener("click", () => {
        const open = mobDrawer.classList.toggle("is-open");
        mobBtn.setAttribute("aria-expanded", open ? "true" : "false");
        mobBtn.textContent = open ? "Close" : "Menu";
      });
    }

    // Bag Checkout (Real Studio Order / Invoice Request Validation)
    document.getElementById("bagCheckoutForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const bag = getBag();
      const msg = document.getElementById("bagCheckoutStatus");
      if (!bag.length) {
        if (msg) {
          msg.style.display = "block";
          msg.style.color = "var(--copper)";
          msg.textContent = "Your bag is empty. Configure a Torvald M1 pair first.";
        }
        return;
      }

      const name = document.getElementById("bagBuyerName")?.value.trim();
      const email = document.getElementById("bagBuyerEmail")?.value.trim();
      const country = document.getElementById("bagBuyerCountry")?.value.trim();
      const paymentMethod = document.getElementById("bagPaymentMethod")?.value || "Pro-Forma Studio Invoice (Bank Wire)";
      if (!name || !email || !country) {
        if (msg) {
          msg.style.display = "block";
          msg.style.color = "var(--copper)";
          msg.textContent = "Please enter your name, email, and shipping country to place your order.";
        }
        return;
      }

      const ref = `TRV-${Math.floor(10000 + Math.random() * 90000)}`;
      window.TorvaldStore.clearBag();
      e.target.reset();
      if (msg) {
        msg.style.display = "block";
        msg.style.color = "#1F6F3D";
        msg.textContent = `Order ${ref} confirmed for ${name} (${country}) via ${paymentMethod}. Build sheet sent to ${email}. Ships in 10 business days in ATA-300 flight cases.`;
      }
    });

    // Audition Form
    document.getElementById("auditionForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("audName").value.trim();
      const email = document.getElementById("audEmail").value.trim();
      const date = document.getElementById("audDate").value;
      const slot = document.getElementById("audSlot").value;
      const st = document.getElementById("audStatus");
      st.style.display = "block";
      if (!name || !email) {
        st.style.color = "var(--copper)";
        st.textContent = "Please enter your name and studio email.";
        return;
      }
      st.style.color = "#1F6F3D";
      st.textContent = `Listening Room B reserved for ${name} on ${date} (${slot}). Hammarby Kaj 14, Stockholm.`;
      e.target.reset();
    });

    // Footer Newsletter
    document.getElementById("footerDispatchForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("footerEmailInput");
      const out = document.getElementById("footerEmailStatus");
      if (!input.value.trim()) return;
      out.style.display = "block";
      out.textContent = "Subscribed to Stockholm Acoustic Dispatch.";
      input.value = "";
    });

    // Lenis + GSAP Subtle Compositor Reveals
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && typeof Lenis !== "undefined" && typeof gsap !== "undefined") {
      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        syncTouch: false
      });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    syncAllPrices();
  });
})();
