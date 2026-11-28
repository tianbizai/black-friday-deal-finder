// Bootstrap and hash routing for the deal finder.
//
// Routes:
//   #/                              home: stats, controls, deal grid
//   #/?cat=gaming&min=40&sort=...   home with filter state in the hash
//   #/deal/<id>                     one deal's detail page
//
// Filter changes rewrite the hash, so a filtered view is shareable and
// the back button works the way shoppers expect.

let currentState = defaultFilterState();

function parseRoute() {
  const hash = window.location.hash || "#/";
  const raw = hash.replace(/^#/, "");
  const [path, query] = raw.split("?");
  const params = new URLSearchParams(query || "");
  if (path.startsWith("/deal/")) {
    return { view: "detail", id: path.slice("/deal/".length) };
  }
  return { view: "home", state: stateFromQuery(params) };
}

function renderHome(state) {
  currentState = state;
  const filtered = sortDeals(applyFilters(DEALS, state), state.sort);
  const app = document.getElementById("app");
  app.innerHTML =
    renderStats(DEALS) +
    renderControls(state, filtered.length, DEALS.length) +
    renderGrid(filtered) +
    renderFooter();
  wireControls(state);
}

function renderDetailPage(id) {
  const deal = DEALS.find((d) => d.id === id);
  const app = document.getElementById("app");
  if (!deal) {
    app.innerHTML =
      '<section class="grid-empty"><h1>Deal not found</h1>' +
      '<p>That deal id is not in the finder. <a href="#/">Back to all deals</a>.</p></section>' +
      renderFooter();
    return;
  }
  app.innerHTML = renderDetail(deal, DEALS) + renderFooter();
  window.scrollTo(0, 0);
}

function updateRoute(patch) {
  const next = { ...currentState, ...patch };
  const target = queryFromState(next);
  if (window.location.hash === target || (target === "#/" && !window.location.hash)) {
    renderHome(next);
  } else {
    window.location.hash = target;
  }
}

function wireControls(state) {
  const search = document.getElementById("search-input");
  if (search) {
    search.addEventListener("input", () => {
      // Re-render would steal focus, so filter the grid in place and
      // sync the hash silently for shareability.
      const next = { ...currentState, q: search.value };
      currentState = next;
      const filtered = sortDeals(applyFilters(DEALS, next), next.sort);
      const grid = document.querySelector(".grid, .grid-empty");
      if (grid) {
        const wrapper = document.createElement("div");
        wrapper.innerHTML = renderGrid(filtered);
        grid.replaceWith(wrapper.firstElementChild);
      }
      const count = document.getElementById("result-count");
      if (count) count.textContent = filtered.length + " of " + DEALS.length + " deals";
      history.replaceState(null, "", queryFromState(next));
    });
  }

  document.querySelectorAll("[data-cat]").forEach((button) => {
    button.addEventListener("click", () =>
      updateRoute({ cat: button.getAttribute("data-cat") })
    );
  });

  const bind = (id, key, coerce) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("change", () =>
        updateRoute({ [key]: coerce ? coerce(el.value) : el.value })
      );
    }
  };
  bind("store-select", "store");
  bind("min-select", "min", (v) => Number(v) || 0);
  bind("verdict-select", "verdict");
  bind("sort-select", "sort");
}

function render() {
  const route = parseRoute();
  if (route.view === "detail") {
    renderDetailPage(route.id);
  } else {
    renderHome(route.state);
  }
}

window.addEventListener("hashchange", render);
render();
