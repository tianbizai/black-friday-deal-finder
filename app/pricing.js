// Pricing math and deal scoring. Pure helpers, no DOM access.

// Format a number as a US price: 1299 -> "$1,299", 54.87 -> "$54.87".
function formatMoney(value) {
  const rounded = Math.round(value * 100) / 100;
  const hasCents = Math.abs(rounded % 1) > 0.001;
  return (
    "$" +
    rounded.toLocaleString("en-US", {
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}

// Whole-percent discount of a deal, e.g. 149 vs 249 -> 40.
function discountPercent(deal) {
  if (!deal.usualPrice || deal.usualPrice <= deal.salePrice) return 0;
  return Math.round((1 - deal.salePrice / deal.usualPrice) * 100);
}

// Absolute dollars saved versus the usual price.
function savings(deal) {
  return Math.max(0, Math.round((deal.usualPrice - deal.salePrice) * 100) / 100);
}

// How far this deal's price sits below the best other-store price for the
// same product name. Positive means this store is the cheaper one.
function crossStoreDelta(deal, allDeals) {
  const others = allDeals.filter(
    (d) => d.name === deal.name && d.id !== deal.id
  );
  if (others.length === 0) return null;
  const bestOther = Math.min(...others.map((d) => d.salePrice));
  return Math.round((bestOther - deal.salePrice) * 100) / 100;
}

// Verdict presentation: label and chip class per tier.
const VERDICTS = {
  "all-time-low": { label: "All-time low", chip: "verdict-low" },
  strong: { label: "Strong deal", chip: "verdict-strong" },
  decent: { label: "Decent", chip: "verdict-decent" },
  weak: { label: "Weak deal", chip: "verdict-weak" },
};

function verdictLabel(deal) {
  return (VERDICTS[deal.verdict] || VERDICTS.decent).label;
}

function verdictClass(deal) {
  return (VERDICTS[deal.verdict] || VERDICTS.decent).chip;
}

// 0-100 score blending discount depth, the verdict tier and raw savings,
// so a shopper can sort "best deal" without reading every card.
function dealScore(deal) {
  const tierBonus = {
    "all-time-low": 25,
    strong: 15,
    decent: 5,
    weak: -15,
  };
  let score = discountPercent(deal);
  score += tierBonus[deal.verdict] ?? 0;
  score += Math.min(15, savings(deal) / 25);
  return Math.max(0, Math.min(100, Math.round(score)));
}

// Score band wording shown next to the numeric score.
function scoreBand(score) {
  if (score >= 80) return "Exceptional";
  if (score >= 60) return "Great";
  if (score >= 40) return "Fair";
  return "Thin";
}
