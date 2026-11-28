// Rendering: header stats, filter controls, deal cards, grid, detail page.
// Everything is built from the data in data.js plus the helpers in
// pricing.js and filters.js. No framework, no network calls.

function esc(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Top strip of headline numbers computed from the full deal list.
function renderStats(deals) {
  const stores = new Set(deals.map((d) => d.store));
  const totalSavings = deals.reduce((sum, d) => sum + savings(d), 0);
  const avgDiscount = Math.round(
    deals.reduce((sum, d) => sum + discountPercent(d), 0) / deals.length
  );
  const lows = deals.filter((d) => d.verdict === "all-time-low").length;
  const stats = [
    { value: String(deals.length), label: "hand-checked deals" },
    { value: String(stores.size), label: "stores compared" },
    { value: avgDiscount + "%", label: "average discount" },
    { value: formatMoney(totalSavings), label: "total savings vs usual prices" },
    { value: String(lows), label: "all-time lows" },
  ];
  return (
    '<section class="stats" aria-label="Finder summary">' +
    stats
      .map(
        (s) =>
          '<div class="stat"><span class="stat-value">' +
          esc(s.value) +
          '</span><span class="stat-label">' +
          esc(s.label) +
          "</span></div>"
      )
      .join("") +
    "</section>"
  );
}

// Search box, category chips, store / discount / verdict / sort selects.
// The active state always reflects the current filter state.
function renderControls(state, visibleCount, totalCount) {
  const chips = [{ id: "all", label: "All categories" }, ...CATEGORIES]
    .map(
      (c) =>
        '<button type="button" class="chip' +
        (state.cat === c.id ? " chip-active" : "") +
        '" data-cat="' +
        esc(c.id) +
        '">' +
        esc(c.label) +
        "</button>"
    )
    .join("");

  const storeOptions = ['<option value="all">All stores</option>']
    .concat(
      STORES.map(
        (s) =>
          '<option value="' +
          esc(s) +
          '"' +
          (state.store === s ? " selected" : "") +
          ">" +
          esc(s) +
          "</option>"
      )
    )
    .join("");

  const minOptions = MIN_DISCOUNT_OPTIONS.map(
    (m) =>
      '<option value="' +
      m +
      '"' +
      (state.min === m ? " selected" : "") +
      ">" +
      (m === 0 ? "Any discount" : m + "% off or more") +
      "</option>"
  ).join("");

  const verdictOptions = VERDICT_FILTERS.map(
    (v) =>
      '<option value="' +
      v.id +
      '"' +
      (state.verdict === v.id ? " selected" : "") +
      ">" +
      esc(v.label) +
      "</option>"
  ).join("");

  const sortOptions = SORT_MODES.map(
    (s) =>
      '<option value="' +
      s.id +
      '"' +
      (state.sort === s.id ? " selected" : "") +
      ">" +
      esc(s.label) +
      "</option>"
  ).join("");

  return (
    '<section class="controls" aria-label="Search and filters">' +
    '<div class="search-row">' +
    '<label class="search-label" for="search-input">Search deals</label>' +
    '<input id="search-input" type="search" placeholder="Try &quot;Sony&quot;, &quot;OLED&quot; or &quot;robot vacuum&quot;" value="' +
    esc(state.q) +
    '">' +
    '<span class="result-count" id="result-count">' +
    visibleCount +
    " of " +
    totalCount +
    " deals</span>" +
    "</div>" +
    '<div class="chip-row" role="group" aria-label="Category">' +
    chips +
    "</div>" +
    '<div class="select-row">' +
    '<label>Store <select id="store-select">' +
    storeOptions +
    "</select></label>" +
    '<label>Discount <select id="min-select">' +
    minOptions +
    "</select></label>" +
    '<label>Verdict <select id="verdict-select">' +
    verdictOptions +
    "</select></label>" +
    '<label>Sort by <select id="sort-select">' +
    sortOptions +
    "</select></label>" +
    "</div>" +
    "</section>"
  );
}

// One deal card for the grid.
function renderCard(deal) {
  const pct = discountPercent(deal);
  const score = dealScore(deal);
  return (
    '<article class="card">' +
    '<div class="card-top">' +
    '<span class="discount-badge">-' +
    pct +
    "%</span>" +
    '<span class="score-badge" title="Deal score ' +
    score +
    ' of 100">' +
    score +
    " · " +
    esc(scoreBand(score)) +
    "</span>" +
    "</div>" +
    '<p class="card-cat">' +
    esc(categoryLabel(deal.category)) +
    " · " +
    esc(deal.store) +
    "</p>" +
    '<h3 class="card-name"><a href="#/deal/' +
    esc(deal.id) +
    '">' +
    esc(deal.name) +
    "</a></h3>" +
    '<p class="card-blurb">' +
    esc(deal.blurb) +
    "</p>" +
    '<p class="card-price"><span class="sale-price">' +
    formatMoney(deal.salePrice) +
    '</span> <span class="usual-price">' +
    formatMoney(deal.usualPrice) +
    '</span> <span class="save-note">save ' +
    formatMoney(savings(deal)) +
    "</span></p>" +
    '<p class="verdict-line"><span class="verdict-chip ' +
    verdictClass(deal) +
    '">' +
    esc(verdictLabel(deal)) +
    "</span></p>" +
    '<p class="card-evidence">' +
    esc(deal.evidence) +
    "</p>" +
    (deal.condition
      ? '<p class="card-condition">Note: ' + esc(deal.condition) + "</p>"
      : "") +
    '<p class="card-meta">Checked ' +
    esc(deal.checkedAt) +
    " · via " +
    esc(deal.source) +
    "</p>" +
    '<p class="card-actions"><a class="deal-link" href="' +
    esc(deal.url) +
    '" target="_blank" rel="noopener">View at ' +
    esc(deal.store) +
    '</a> <a class="detail-link" href="#/deal/' +
    esc(deal.id) +
    '">Details</a></p>' +
    "</article>"
  );
}

function renderGrid(deals) {
  if (deals.length === 0) {
    return (
      '<section class="grid-empty"><h2>No deals match those filters</h2>' +
      "<p>Loosen the discount floor or clear the search; every deal in the finder is listed under All categories.</p></section>"
    );
  }
  return (
    '<section class="grid" aria-label="Deals">' +
    deals.map(renderCard).join("") +
    "</section>"
  );
}

// Cross-store comparison block for the detail page.
function renderAlsoAt(deal, allDeals) {
  const others = alsoAt(deal, allDeals);
  if (others.length === 0) return "";
  const rows = others
    .map((other) => {
      const delta = Math.round((other.salePrice - deal.salePrice) * 100) / 100;
      const note =
        delta > 0
          ? formatMoney(delta) + " more than here"
          : delta < 0
            ? formatMoney(-delta) + " less than here"
            : "same price";
      return (
        '<li><a href="#/deal/' +
        esc(other.id) +
        '">' +
        esc(other.store) +
        "</a>: <strong>" +
        formatMoney(other.salePrice) +
        "</strong> (" +
        note +
        ' · verdict: ' +
        esc(verdictLabel(other)) +
        ")</li>"
      );
    })
    .join("");
  return (
    '<section class="also-at"><h2>Also at</h2><ul>' + rows + "</ul></section>"
  );
}

// Full detail page for one deal.
function renderDetail(deal, allDeals) {
  const pct = discountPercent(deal);
  const score = dealScore(deal);
  return (
    '<article class="detail">' +
    '<p class="back-line"><a href="#/">&larr; Back to all deals</a></p>' +
    '<p class="card-cat">' +
    esc(categoryLabel(deal.category)) +
    " · " +
    esc(deal.brand) +
    "</p>" +
    '<h1 class="detail-name">' +
    esc(deal.name) +
    "</h1>" +
    '<p class="detail-blurb">' +
    esc(deal.blurb) +
    "</p>" +
    '<div class="detail-price-box">' +
    '<p class="detail-price"><span class="sale-price big">' +
    formatMoney(deal.salePrice) +
    '</span> <span class="usual-price">' +
    formatMoney(deal.usualPrice) +
    '</span> <span class="discount-badge big-badge">-' +
    pct +
    "%</span></p>" +
    '<p class="save-note">You save ' +
    formatMoney(savings(deal)) +
    " at " +
    esc(deal.store) +
    " · Deal score " +
    score +
    "/100 (" +
    esc(scoreBand(score)) +
    ")</p>" +
    '<p><a class="deal-link big-link" href="' +
    esc(deal.url) +
    '" target="_blank" rel="noopener">View this deal at ' +
    esc(deal.store) +
    "</a></p>" +
    "</div>" +
    '<section class="detail-verdict"><h2>Our verdict: ' +
    esc(verdictLabel(deal)) +
    '</h2><p><span class="verdict-chip ' +
    verdictClass(deal) +
    '">' +
    esc(verdictLabel(deal)) +
    "</span></p><p>" +
    esc(deal.evidence) +
    "</p>" +
    (deal.condition
      ? '<p class="card-condition">Condition to know: ' +
        esc(deal.condition) +
        "</p>"
      : "") +
    "</section>" +
    renderAlsoAt(deal, allDeals) +
    '<section class="detail-source"><h2>How this price was checked</h2>' +
    "<p>Price read on " +
    esc(deal.checkedAt) +
    " from " +
    esc(deal.source) +
    ", which names " +
    esc(deal.store) +
    " as the seller. Usual price is the store's regular or list price shown with the deal. Prices move fast during Black Friday weekend; confirm at checkout.</p></section>" +
    "</article>"
  );
}

// Honest-methodology footer shown on every page.
function renderFooter() {
  return (
    '<footer class="site-footer">' +
    "<p><strong>How this finder works:</strong> every price was read on " +
    CHECKED_AT +
    " at the named store or in a named deals roundup that credits that store, and each deal carries the time and source of its check. " +
    "Verdicts are our own honest read of the discount, including calling out inflated list prices and weak deals. " +
    "Black Friday ran on Nov 27, 2026; most of these prices are expected to hold through Cyber Monday, Nov 30, but stock and prices can change at any time.</p>" +
    "</footer>"
  );
}
