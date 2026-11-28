// Filter and sort state, plus the pure logic that applies it to DEALS.

const SORT_MODES = [
  { id: "best-score", label: "Best score" },
  { id: "biggest-discount", label: "Biggest discount %" },
  { id: "most-savings", label: "Most dollars saved" },
  { id: "lowest-price", label: "Lowest price" },
];

const MIN_DISCOUNT_OPTIONS = [0, 20, 30, 40, 50];

const VERDICT_FILTERS = [
  { id: "all", label: "All verdicts" },
  { id: "all-time-low", label: "All-time lows only" },
  { id: "strong", label: "Strong deals only" },
  { id: "decent", label: "Decent only" },
  { id: "weak", label: "Weak deals (see why)" },
];

function defaultFilterState() {
  return {
    q: "",
    cat: "all",
    store: "all",
    min: 0,
    verdict: "all",
    sort: "best-score",
  };
}

// Parse "#/?cat=gaming&min=40&q=sony" style hashes into filter state.
function stateFromQuery(params) {
  const state = defaultFilterState();
  if (params.get("q")) state.q = params.get("q");
  if (params.get("cat")) state.cat = params.get("cat");
  if (params.get("store")) state.store = params.get("store");
  if (params.get("min")) state.min = Number(params.get("min")) || 0;
  if (params.get("verdict")) state.verdict = params.get("verdict");
  if (params.get("sort")) state.sort = params.get("sort");
  return state;
}

// Serialize state back into a hash query (defaults omitted for clean URLs).
function queryFromState(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.cat !== "all") params.set("cat", state.cat);
  if (state.store !== "all") params.set("store", state.store);
  if (state.min > 0) params.set("min", String(state.min));
  if (state.verdict !== "all") params.set("verdict", state.verdict);
  if (state.sort !== "best-score") params.set("sort", state.sort);
  const qs = params.toString();
  return qs ? "#/?" + qs : "#/";
}

// Does one deal survive every active filter?
function dealMatches(deal, state) {
  if (state.cat !== "all" && deal.category !== state.cat) return false;
  if (state.store !== "all" && deal.store !== state.store) return false;
  if (state.min > 0 && discountPercent(deal) < state.min) return false;
  if (state.verdict !== "all" && deal.verdict !== state.verdict) return false;
  if (state.q) {
    const haystack = (
      deal.name +
      " " +
      deal.brand +
      " " +
      deal.store +
      " " +
      categoryLabel(deal.category)
    ).toLowerCase();
    const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.every((t) => haystack.includes(t))) return false;
  }
  return true;
}

function applyFilters(deals, state) {
  return deals.filter((d) => dealMatches(d, state));
}

function sortDeals(deals, mode) {
  const sorted = [...deals];
  switch (mode) {
    case "biggest-discount":
      sorted.sort(
        (a, b) =>
          discountPercent(b) - discountPercent(a) || dealScore(b) - dealScore(a)
      );
      break;
    case "most-savings":
      sorted.sort((a, b) => savings(b) - savings(a));
      break;
    case "lowest-price":
      sorted.sort((a, b) => a.salePrice - b.salePrice);
      break;
    case "best-score":
    default:
      sorted.sort(
        (a, b) =>
          dealScore(b) - dealScore(a) || discountPercent(b) - discountPercent(a)
      );
      break;
  }
  return sorted;
}

function categoryLabel(id) {
  const found = CATEGORIES.find((c) => c.id === id);
  return found ? found.label : id;
}

// Other-store listings of the same product, cheapest first.
function alsoAt(deal, allDeals) {
  return allDeals
    .filter((d) => d.name === deal.name && d.id !== deal.id)
    .sort((a, b) => a.salePrice - b.salePrice);
}
