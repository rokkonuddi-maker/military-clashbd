(function () {
  "use strict";

  const DATA_URL = "data/bangladesh-equipment.json";
  const HOST_SELECTOR = "#equipment, [data-section='equipment'], .equipment-section";

  const state = {
    items: [],
    meta: null,
    search: "",
    branch: "ALL",
    category: "ALL"
  };

  function findHostContainer() {
    const direct = document.getElementById("bd-equipment-app");
    if (direct) return direct;

    const section = document.querySelector(HOST_SELECTOR);
    if (!section) return null;

    const mount = document.createElement("div");
    mount.id = "bd-equipment-app";
    mount.className = "bd-eq-wrapper";
    section.appendChild(mount);
    return mount;
  }

  function statusClass(status) {
    const normalized = String(status || "").toLowerCase();
    if (normalized.includes("on order")) return "bd-eq-badge--order";
    if (normalized.includes("in service") || normalized.includes("active")) return "bd-eq-badge--active";
    if (normalized.includes("not confirmed")) return "bd-eq-badge--unconfirmed";
    return "bd-eq-badge--unknown";
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function renderError(mount, message) {
    mount.replaceChildren();
    const box = createEl("div", "bd-eq-error");
    box.setAttribute("role", "alert");
    box.appendChild(createEl("strong", null, "Unable to load Bangladesh equipment database."));
    box.appendChild(createEl("p", null, message));
    mount.appendChild(box);
  }

  function getFilteredItems() {
    const q = state.search.trim().toLowerCase();
    return state.items.filter((item) => {
      const branchMatch = state.branch === "ALL" || item.military_branch === state.branch;
      const categoryMatch = state.category === "ALL" || item.equipment_category === state.category;
      const nameText = [
        item.equipment_name,
        item.model_or_variant,
        item.equipment_type,
        item.country_of_origin
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const searchMatch = !q || nameText.includes(q);
      return branchMatch && categoryMatch && searchMatch;
    });
  }

  function renderCard(item) {
    const card = createEl("article", "bd-eq-card");

    const top = createEl("div", "bd-eq-card__top");
    top.appendChild(createEl("h4", "bd-eq-card__title", item.equipment_name || "Unnamed Equipment"));
    top.appendChild(
      createEl(
        "span",
        "bd-eq-badge " + statusClass(item.operational_status),
        item.operational_status || "Status not specified"
      )
    );
    card.appendChild(top);

    const metaLine = [item.military_branch, item.equipment_category, item.equipment_type]
      .filter(Boolean)
      .join(" · ");
    card.appendChild(createEl("p", "bd-eq-card__sub", metaLine || "Branch/Category not specified"));

    const dl = createEl("dl", "bd-eq-specs");
    const rows = [
      ["Variant", item.model_or_variant ?? "Not specified"],
      ["Reported Qty", item.reported_quantity ?? "Not specified"],
      ["Origin", item.country_of_origin ?? "Not specified"],
      ["Source", item.source_information ?? "Not specified"]
    ];

    rows.forEach(([label, val]) => {
      const dt = createEl("dt", null, label);
      const dd = createEl("dd", null, val);
      dl.appendChild(dt);
      dl.appendChild(dd);
    });
    card.appendChild(dl);

    if (item.notes) {
      card.appendChild(createEl("p", "bd-eq-card__notes", item.notes));
    }

    return card;
  }

  function renderApp(mount) {
    mount.replaceChildren();

    const header = createEl("div", "bd-eq-header");
    header.appendChild(createEl("h3", "bd-eq-title", "Bangladesh Armed Forces Equipment (2026)"));

    const disclaimerText =
      (state.meta && state.meta.disclaimer) ||
      "Disclaimer: Reported quantities and operational statuses are based on open-source/Wikipedia-derived records and may require further verification. Equipment on order is never counted as in service.";
    header.appendChild(createEl("p", "bd-eq-disclaimer", disclaimerText));
    mount.appendChild(header);

    const controls = createEl("div", "bd-eq-controls");

    const searchInput = createEl("input", "bd-eq-search");
    searchInput.type = "search";
    searchInput.placeholder = "Search by equipment name or variant...";
    searchInput.setAttribute("aria-label", "Search Bangladesh equipment");
    searchInput.value = state.search;
    searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      updateResultsOnly(mount);
    });
    controls.appendChild(searchInput);

    const branchSelect = createEl("select", "bd-eq-select");
    branchSelect.setAttribute("aria-label", "Filter by military branch");
    ["ALL", "Bangladesh Army", "Bangladesh Air Force", "Bangladesh Navy"].forEach((branch) => {
      const opt = createEl("option", null, branch === "ALL" ? "All Branches" : branch);
      opt.value = branch;
      if (state.branch === branch) opt.selected = true;
      branchSelect.appendChild(opt);
    });
    branchSelect.addEventListener("change", (e) => {
      state.branch = e.target.value;
      updateResultsOnly(mount);
    });
    controls.appendChild(branchSelect);

    const categories = Array.from(
      new Set(state.items.map((i) => i.equipment_category).filter(Boolean))
    ).sort();
    const categorySelect = createEl("select", "bd-eq-select");
    categorySelect.setAttribute("aria-label", "Filter by equipment category");
    const allCatOpt = createEl("option", null, "All Categories");
    allCatOpt.value = "ALL";
    categorySelect.appendChild(allCatOpt);
    categories.forEach((cat) => {
      const opt = createEl("option", null, cat);
      opt.value = cat;
      if (state.category === cat) opt.selected = true;
      categorySelect.appendChild(opt);
    });
    categorySelect.addEventListener("change", (e) => {
      state.category = e.target.value;
      updateResultsOnly(mount);
    });
    controls.appendChild(categorySelect);

    mount.appendChild(controls);

    const resultsWrap = createEl("div", "bd-eq-results");
    resultsWrap.id = "bd-eq-results";
    mount.appendChild(resultsWrap);

    updateResultsOnly(mount);
  }

  function updateResultsOnly(mount) {
    const resultsWrap = mount.querySelector("#bd-eq-results") || mount;
    resultsWrap.replaceChildren();

    const filtered = getFilteredItems();
    resultsWrap.appendChild(
      createEl("p", "bd-eq-count", `Showing ${filtered.length} of ${state.items.length} entries`)
    );

    if (filtered.length === 0) {
      resultsWrap.appendChild(
        createEl("p", "bd-eq-empty", "No matching equipment found for your current filters.")
      );
      return;
    }

    const grid = createEl("div", "bd-eq-grid");
    filtered.forEach((item) => grid.appendChild(renderCard(item)));
    resultsWrap.appendChild(grid);
  }

  async function init() {
    const mount = findHostContainer();
    if (!mount) return;

    mount.replaceChildren(createEl("p", "bd-eq-loading", "Loading Bangladesh equipment database..."));

    try {
      const res = await fetch(DATA_URL, { cache: "no-cache" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} while fetching ${DATA_URL}`);
      }
      const payload = await res.json();
      if (!payload || !Array.isArray(payload.items)) {
        throw new Error("Invalid JSON structure: expected an 'items' array.");
      }
      state.items = payload.items;
      state.meta = payload.meta || null;
      renderApp(mount);
    } catch (err) {
      renderError(
        mount,
        `Check that data/bangladesh-equipment.json is published in your repository. Details: ${err.message}`
      );
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
