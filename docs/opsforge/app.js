(() => {
  // Mobile nav toggle
  const toggle = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("[data-nav-links]");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Close" : "Menu";
    });
  }

  // Interactive Automation ROI Calculator
  const hrsEl = document.getElementById("roiHours");
  const rateEl = document.getElementById("roiRate");
  const covEl = document.getElementById("roiCoverage");
  if (hrsEl && rateEl && covEl) {
    const hrsOut = document.getElementById("roiHoursVal");
    const rateOut = document.getElementById("roiRateVal");
    const covOut = document.getElementById("roiCoverageVal");
    const annualOut = document.getElementById("roiAnnual");
    const monthlyOut = document.getElementById("roiMonthly");
    const paybackOut = document.getElementById("roiPayback");
    const fmt = (n) => "$" + Math.round(n).toLocaleString("en-US");

    function updateRoi() {
      const hrs = Number(hrsEl.value);
      const rate = Number(rateEl.value);
      const cov = Number(covEl.value) / 100;
      const weeklySaved = hrs * rate * cov;
      const monthlySaved = weeklySaved * 4.33;
      const annualSaved = weeklySaved * 52;
      const sprintCost = 4800;
      const paybackWeeks = weeklySaved > 0 ? Math.max(1, Math.ceil(sprintCost / weeklySaved)) : 0;

      hrsOut.textContent = `${hrs} hrs/wk`;
      rateOut.textContent = `$${rate}/hr`;
      covOut.textContent = `${Math.round(cov * 100)}%`;
      annualOut.textContent = fmt(annualSaved);
      monthlyOut.textContent = fmt(monthlySaved) + "/mo";
      paybackOut.textContent = `${paybackWeeks} wks`;
    }
    [hrsEl, rateEl, covEl].forEach((el) => el.addEventListener("input", updateRoi));
    updateRoi();
  }

  // Case study category filter
  const chips = [...document.querySelectorAll("[data-filter]")];
  const cards = [...document.querySelectorAll("[data-category]")];
  if (chips.length && cards.length) {
    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        chips.forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        const cat = chip.dataset.filter;
        cards.forEach((card) => {
          card.style.display = cat === "all" || card.dataset.category === cat ? "" : "none";
        });
      });
    });
  }

  // FAQ accordion
  document.querySelectorAll(".faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const isOpen = item.classList.toggle("open");
      btn.querySelector("span").textContent = isOpen ? "−" : "+";
    });
  });

  // Audit brief form (client-side preview confirmation)
  const form = document.getElementById("opsAuditForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const company = document.getElementById("fCompany")?.value?.trim() || "your team";
      const stack = document.getElementById("fTrack")?.value || "Ops Audit Sprint";
      const box = document.getElementById("formConfirm");
      if (box) {
        box.textContent = `Audit brief staged for ${company} (${stack}). In your live Framer deployment, connect this form to Framer Forms, Webhook, or Cal.com.`;
        box.style.display = "block";
      }
    });
  }
})();
