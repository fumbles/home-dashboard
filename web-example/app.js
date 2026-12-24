"use strict";

function mountDashboard(root, apps, assetPath = "") {
  const scope = root === document.documentElement ? document : root;
  const events = new AbortController();
  const state = { category: "All", query: "", favorites: new Set(readJson("homelab-demo-favorites", [])) };
  const grid = scope.querySelector("#app-grid");
  const filters = scope.querySelector("#filters");
  const search = scope.querySelector("#search-input");
  const emptyState = scope.querySelector("#empty-state");
  const sectionTitle = scope.querySelector("#section-title");
  const resultCount = scope.querySelector("#result-count");
  const categories = ["All", "Favorites", ...new Set(apps.map((app) => app.category))];

  function readJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }

  function visibleApps() {
    const query = state.query.trim().toLowerCase();
    return apps.filter((app) => {
      if (app.category === "Private" && state.category !== "Private") return false;
      const inCategory = state.category === "All" ||
        (state.category === "Favorites" ? state.favorites.has(app.url) : app.category === state.category);
      const matches = !query || `${app.name} ${app.description} ${app.category}`.toLowerCase().includes(query);
      return inCategory && matches;
    }).sort((a, b) => Number(state.favorites.has(b.url)) - Number(state.favorites.has(a.url)));
  }

  function renderFilters() {
    filters.replaceChildren(...categories.map((category) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = category;
      button.className = category === state.category ? "active" : "";
      button.setAttribute("aria-pressed", String(category === state.category));
      button.addEventListener("click", () => { state.category = category; render(); });
      return button;
    }));
  }

  function appCard(app, index) {
    const favorite = state.favorites.has(app.url);
    const article = document.createElement("article");
    article.className = "app-card";
    article.style.setProperty("--delay", `${Math.min(index, 12) * 25}ms`);
    article.innerHTML = `
      <a class="card-link" href="${app.url}" target="_blank" rel="noreferrer" aria-label="Open ${app.name}">
        <span class="app-icon color-${app.color}" aria-hidden="true">${app.glyph}</span>
        <span class="app-copy"><strong>${app.name}</strong><small>${app.description}</small></span>
        <svg class="launch-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M18 6h8v8h-2V9.414L15.414 18 14 16.586 22.586 8H18V6Z"/><path d="M25 25H7V7h7V5H7a2.002 2.002 0 0 0-2 2v18a2.002 2.002 0 0 0 2 2h18a2.002 2.002 0 0 0 2-2v-7h-2Z"/></svg>
      </a>
      <button class="favorite ${favorite ? "selected" : ""}" type="button" aria-label="${favorite ? "Remove" : "Add"} ${app.name} ${favorite ? "from" : "to"} favorites" title="${favorite ? "Remove from" : "Add to"} favorites">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="${favorite ? "m16 2.2 4.33 8.77 9.67 1.41-7 6.82 1.65 9.63L16 24.28l-8.65 4.55L9 19.2l-7-6.82 9.67-1.41Z" : "m16 2.2 4.33 8.77 9.67 1.41-7 6.82 1.65 9.63L16 24.28l-8.65 4.55L9 19.2l-7-6.82 9.67-1.41Zm0 4.52-3.01 6.1-6.73.98 4.87 4.74-1.15 6.7L16 22.08l6.02 3.16-1.15-6.7 4.87-4.74-6.73-.98Z"}"/></svg>
      </button>`;
    article.querySelector(".favorite").addEventListener("click", () => {
      favorite ? state.favorites.delete(app.url) : state.favorites.add(app.url);
      localStorage.setItem("homelab-demo-favorites", JSON.stringify([...state.favorites]));
      render();
    });
    return article;
  }

  function render() {
    const visible = visibleApps();
    renderFilters();
    grid.replaceChildren(...visible.map(appCard));
    emptyState.hidden = visible.length !== 0;
    grid.hidden = visible.length === 0;
    sectionTitle.textContent = state.query ? `Results for “${state.query}”` : state.category === "All" ? "All services" : state.category;
    resultCount.textContent = `${visible.length} ${visible.length === 1 ? "service" : "services"}`;
  }

  function setTheme(theme) {
    root.dataset.theme = theme;
    localStorage.setItem("homelab-demo-theme", theme);
    if (scope === document) {
      document.querySelector("meta[name='theme-color']").content = theme === "dark" ? "#161616" : "#ffffff";
    }
  }

  async function loadJokes() {
    try {
      const response = await fetch(assetPath + "jokes.json", { signal: events.signal });
      if (!response.ok) return;
      const data = await response.json();
      const jokes = data.filter((joke) => typeof joke.setup === "string" && typeof joke.punchline === "string");
      if (!jokes.length) return;

      const setup = scope.querySelector("#joke-setup");
      const punchline = scope.querySelector("#joke-punchline");
      const button = scope.querySelector("#joke-refresh");
      let previous = sessionStorage.getItem("homelab-demo-last-joke");

      function showJoke() {
        const choices = jokes.filter((joke) => joke.setup !== previous);
        const pool = choices.length ? choices : jokes;
        const joke = pool[Math.floor(Math.random() * pool.length)];
        setup.textContent = joke.setup;
        punchline.textContent = joke.punchline;
        previous = joke.setup;
        sessionStorage.setItem("homelab-demo-last-joke", previous);
      }

      showJoke();
      button.hidden = false;
      button.addEventListener("click", showJoke);
    } catch {
      // The static fallback headline keeps the dashboard usable offline.
    }
  }

  const savedTheme = localStorage.getItem("homelab-demo-theme");
  setTheme(savedTheme || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
  scope.querySelector("#theme-toggle").addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));
  search.addEventListener("input", (event) => { state.query = event.target.value; render(); });
  scope.querySelector("#clear-search").addEventListener("click", () => { search.value = ""; state.query = ""; search.focus(); render(); });
  scope.addEventListener("keydown", (event) => {
    if ((event.key === "/" && !search.matches(":focus")) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")) {
      event.preventDefault(); search.focus();
    }
    if (event.key === "Escape" && search.matches(":focus")) { search.value = ""; state.query = ""; search.blur(); render(); }
  }, { signal: events.signal });

  scope.querySelector("#app-count").textContent = apps.length;
  scope.querySelector("#category-count").textContent = categories.length - 2;
  render();
  loadJokes();
  return () => events.abort();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = mountDashboard;
} else {
  mountDashboard(document.documentElement, window.DASHBOARD_APPS || []);
}
