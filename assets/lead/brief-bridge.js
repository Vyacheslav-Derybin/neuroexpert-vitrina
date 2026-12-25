/* Связка блока [data-brief] на главной с единым черновиком заявки (S03 · L01).
   Не дублирует поведение S06: только передаёт выбор в DyLead и показывает цену/срок. */
(() => {
  "use strict";
  const brief = document.querySelector("[data-brief]");
  if (!brief || !window.DyLead) return;
  const Lead = window.DyLead;
  const cat = Lead.catalog();
  const chips = Array.from(brief.querySelectorAll("[data-brief-chip]"));
  const input = brief.querySelector("[data-brief-niche]");
  const terms = brief.querySelector("[data-brief-terms]");
  const continueLink = brief.querySelector("[data-brief-continue]");
  const pkgs = (cat.prices && cat.prices.packages) || [];
  const pkgByValue = new Map(pkgs.map((p) => [("комплект " + p.title).toLowerCase(), p]));

  function selected() {
    return chips.filter((c) => c.getAttribute("aria-pressed") === "true").map((c) => c.dataset.briefChip);
  }

  function readPackage(list) {
    if (list.length !== 1) return null;
    return pkgByValue.get(String(list[0]).toLowerCase()) || null;
  }

  function renderTerms() {
    if (!terms) return;
    const list = selected();
    const pkg = readPackage(list);
    const niche = input ? input.value.trim() : "";
    const parts = [];
    if (pkg) {
      parts.push(`Комплект «${pkg.title}»: ${pkg.fromText}, срок ${pkg.term}. ${pkg.includes}`);
    } else if (list.length) {
      parts.push(`Модули (${list.length}): ${list.join(", ")}. Стоимость и срок уточняются после аудита.`);
    } else {
      parts.push("Выберите комплект или модули — перенесём выбор в форму заявки.");
    }
    if (niche) parts.push(`Ниша: ${niche}.`);
    terms.textContent = parts.join(" ");
    if (continueLink) {
      const q = pkg ? ("?package=" + pkg.id + "#lead") : "#lead";
      continueLink.setAttribute("href", "/contacts/" + q);
    }
  }

  function syncToStore() {
    const list = selected();
    const pkg = readPackage(list);
    const niche = input ? input.value.trim() : "";
    if (!list.length && !niche) { renderTerms(); return; }
    const res = Lead.applyBrief({ packageId: pkg ? pkg.id : "", modules: pkg ? [] : list, niche });
    if (res && res.conflict) {
      if (terms) terms.textContent = "В черновике уже есть ваш текст. Продолжите в форме и выберите там: заменить черновик или оставить прежний.";
      return;
    }
    renderTerms();
  }

  function reflect() {
    const state = Lead.get();
    let changed = false;
    chips.forEach((chip) => {
      const value = String(chip.dataset.briefChip || "").toLowerCase();
      let on = false;
      if (state.pkg && value === ("комплект " + state.pkg.title).toLowerCase()) on = true;
      if (state.brief && state.brief.modules && state.brief.modules.includes(chip.dataset.briefChip)) on = true;
      if (on) { chip.setAttribute("aria-pressed", "true"); changed = true; }
      else if (state.pkg || (state.brief && state.brief.modules && state.brief.modules.length)) chip.setAttribute("aria-pressed", "false");
    });
    if (input && state.brief && state.brief.niche && !input.value) input.value = state.brief.niche;
    return changed;
  }

  chips.forEach((chip) => chip.addEventListener("click", () => setTimeout(syncToStore, 0)));
  if (input) input.addEventListener("input", () => setTimeout(syncToStore, 0));

  reflect();
  renderTerms();
})();
