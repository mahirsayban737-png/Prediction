const STORAGE_KEY = "wc_prediction_league_v1";

const baseMatches = [
  {
    id: "bra-hai-2026-06-20",
    date: "2026-06-20",
    labelDate: "20 June",
    home: "Brazil",
    away: "Haiti",
    status: "completed",
    result: { home: 3, away: 0 },
    predictions: [
      { name: "Mahir", home: 3, away: 0 },
      { name: "Uthshob", home: 2, away: 0 },
      { name: "Yasin", home: 3, away: 1 },
      { name: "Arkon", home: 3, away: 1 },
      { name: "Muhe", home: 1, away: 0 }
    ]
  },
  {
    id: "ger-ivo-2026-06-21",
    date: "2026-06-21",
    labelDate: "21 June",
    home: "Germany",
    away: "Ivory Coast",
    status: "upcoming",
    result: null,
    predictions: [
      { name: "Uthshob", home: 4, away: 1 },
      { name: "Alif", home: 3, away: 1 },
      { name: "Jony", home: 4, away: 0 }
    ]
  },
  {
    id: "ned-swe-2026-06-21",
    date: "2026-06-21",
    labelDate: "21 June",
    home: "Netherlands",
    away: "Sweden",
    status: "upcoming",
    result: null,
    predictions: [
      { name: "Uthshob", home: 2, away: 1 },
      { name: "Alif", home: 2, away: 1 },
      { name: "Jony", home: 2, away: 1 }
    ]
  },
  {
    id: "arg-mex-2026-06-21",
    date: "2026-06-21",
    labelDate: "21 June",
    home: "Argentina",
    away: "Mexico",
    status: "upcoming",
    result: null,
    predictions: []
  }
];

let state = loadState();
let activeFilter = "all";

const els = {
  quickStats: document.getElementById("quickStats"),
  leaderboardBody: document.getElementById("leaderboardBody"),
  matchList: document.getElementById("matchList"),
  matchTemplate: document.getElementById("matchTemplate"),
  resultForm: document.getElementById("resultForm"),
  resultMatch: document.getElementById("resultMatch"),
  resultHome: document.getElementById("resultHome"),
  resultAway: document.getElementById("resultAway"),
  exportBtn: document.getElementById("exportBtn"),
  importForm: document.getElementById("importForm"),
  importText: document.getElementById("importText"),
  resetBtn: document.getElementById("resetBtn"),
  toast: document.getElementById("toast"),
  installHintBtn: document.getElementById("installHintBtn")
};

function normalizeName(name) {
  return String(name || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function displayName(name) {
  return String(name || "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, c => c.toUpperCase());
}

function loadState() {
  const defaultState = {
    extraPredictions: [],
    resultOverrides: {}
  };
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...defaultState, ...parsed };
  } catch {
    return defaultState;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getMatches() {
  return baseMatches.map(match => {
    const override = state.resultOverrides[match.id];
    const result = override ? { home: Number(override.home), away: Number(override.away) } : match.result;
    const status = result ? "completed" : "upcoming";
    const localPredictions = state.extraPredictions.filter(p => p.matchId === match.id);
    return {
      ...match,
      result,
      status,
      predictions: mergePredictions(match.predictions, localPredictions)
    };
  });
}

function mergePredictions(base, extras) {
  const map = new Map();
  [...base, ...extras].forEach(prediction => {
    const key = normalizeName(prediction.name);
    if (!key) return;
    map.set(key, {
      name: displayName(prediction.name),
      home: Number(prediction.home),
      away: Number(prediction.away),
      source: prediction.matchId ? "local" : "sample"
    });
  });
  return [...map.values()];
}

function scorePrediction(prediction, result) {
  if (!result) return null;
  const homeCorrect = Number(prediction.home) === Number(result.home);
  const awayCorrect = Number(prediction.away) === Number(result.away);
  if (homeCorrect && awayCorrect) return { points: 1, type: "exact", label: "+1" };
  if (homeCorrect || awayCorrect) return { points: 0.5, type: "half", label: "+0.5" };
  return { points: 0, type: "zero", label: "+0" };
}

function leaderboard(matches = getMatches()) {
  const table = new Map();
  matches.forEach(match => {
    match.predictions.forEach(prediction => {
      const key = normalizeName(prediction.name);
      if (!table.has(key)) {
        table.set(key, { name: displayName(prediction.name), points: 0, exact: 0, half: 0, predictions: 0 });
      }
      const row = table.get(key);
      row.name = displayName(prediction.name);
      row.predictions += 1;
      const score = scorePrediction(prediction, match.result);
      if (score) {
        row.points += score.points;
        if (score.type === "exact") row.exact += 1;
        if (score.type === "half") row.half += 1;
      }
    });
  });
  return [...table.values()].sort((a, b) => b.points - a.points || b.exact - a.exact || a.name.localeCompare(b.name));
}

function render() {
  const matches = getMatches();
  renderQuickStats(matches);
  renderLeaderboard(matches);
  renderMatches(matches);
  renderResultOptions(matches);
}

function renderQuickStats(matches) {
  const completed = matches.filter(m => m.status === "completed").length;
  const upcoming = matches.length - completed;
  const allPredictions = matches.reduce((sum, m) => sum + m.predictions.length, 0);
  const leader = leaderboard(matches)[0];
  els.quickStats.innerHTML = [
    statCard(matches.length, "Total matches"),
    statCard(upcoming, "Upcoming matches"),
    statCard(allPredictions, "Predictions saved"),
    statCard(leader ? `${leader.name} (${formatPoints(leader.points)})` : "—", "Current leader")
  ].join("");
}

function statCard(value, label) {
  return `<div class="stat-card"><strong>${escapeHtml(value)}</strong><span>${escapeHtml(label)}</span></div>`;
}

function renderLeaderboard(matches) {
  const rows = leaderboard(matches);
  if (!rows.length) {
    els.leaderboardBody.innerHTML = `<tr><td colspan="6">No predictions yet.</td></tr>`;
    return;
  }
  els.leaderboardBody.innerHTML = rows.map((row, index) => `
    <tr>
      <td><span class="rank-badge ${index === 0 ? "rank-1" : ""}">${index + 1}</span></td>
      <td><strong>${escapeHtml(row.name)}</strong></td>
      <td class="points">${formatPoints(row.points)}</td>
      <td>${row.exact}</td>
      <td>${row.half}</td>
      <td>${row.predictions}</td>
    </tr>
  `).join("");
}

function renderMatches(matches) {
  const filtered = activeFilter === "all" ? matches : matches.filter(m => m.status === activeFilter);
  els.matchList.innerHTML = "";

  if (!filtered.length) {
    els.matchList.innerHTML = `<div class="empty">No ${activeFilter} matches found.</div>`;
    return;
  }

  filtered.forEach(match => {
    const node = els.matchTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".date-pill").textContent = match.labelDate || formatDate(match.date);
    node.querySelector(".home-team").textContent = match.home;
    node.querySelector(".away-team").textContent = match.away;

    const resultBox = node.querySelector(".result-box");
    if (match.result) {
      resultBox.textContent = `${match.result.home} - ${match.result.away}`;
    } else {
      resultBox.textContent = "Pending";
      resultBox.classList.add("pending");
    }

    node.querySelector(".match-meta").innerHTML = matchMeta(match);
    renderPredictionList(node.querySelector(".prediction-list"), match);

    const form = node.querySelector(".prediction-form");
    form.addEventListener("submit", event => {
      event.preventDefault();
      const name = form.querySelector(".name-input").value;
      const home = form.querySelector(".home-input").value;
      const away = form.querySelector(".away-input").value;
      addPrediction(match.id, name, home, away);
      form.reset();
    });

    els.matchList.appendChild(node);
  });
}

function matchMeta(match) {
  const predictionCount = match.predictions.length;
  const status = match.status === "completed" ? "Completed" : "Upcoming";
  const winners = match.result ? matchWinners(match) : [];
  const winnerText = winners.length ? `Winner: ${winners.join(", ")}` : match.result ? "Winner: none" : "Winner: waiting for result";
  return `
    <span class="meta-pill">${escapeHtml(status)}</span>
    <span class="meta-pill">${predictionCount} prediction${predictionCount === 1 ? "" : "s"}</span>
    <span class="meta-pill winner">${escapeHtml(winnerText)}</span>
  `;
}

function matchWinners(match) {
  const exact = match.predictions.filter(p => scorePrediction(p, match.result)?.type === "exact");
  return exact.map(p => displayName(p.name));
}

function renderPredictionList(container, match) {
  if (!match.predictions.length) {
    container.innerHTML = `<div class="empty">No predictions yet. Be first!</div>`;
    return;
  }

  container.innerHTML = match.predictions
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(prediction => {
      const score = scorePrediction(prediction, match.result);
      const pointClass = score ? score.type : "";
      const pointLabel = score ? score.label : "—";
      return `
        <div class="prediction-row">
          <span class="prediction-name">${escapeHtml(displayName(prediction.name))}</span>
          <span class="prediction-score">${prediction.home} - ${prediction.away}</span>
          <span class="prediction-points ${pointClass}">${pointLabel}</span>
        </div>
      `;
    }).join("");
}

function renderResultOptions(matches) {
  els.resultMatch.innerHTML = matches.map(m => `<option value="${m.id}">${escapeHtml(m.labelDate)} — ${escapeHtml(m.home)} vs ${escapeHtml(m.away)}</option>`).join("");
}

function addPrediction(matchId, name, home, away) {
  const cleanName = displayName(name);
  const key = normalizeName(cleanName);
  if (!key) return showToast("Please enter a name.");
  const homeGoals = Number(home);
  const awayGoals = Number(away);
  if (!Number.isInteger(homeGoals) || !Number.isInteger(awayGoals) || homeGoals < 0 || awayGoals < 0) {
    return showToast("Please enter valid goals.");
  }

  state.extraPredictions = state.extraPredictions.filter(p => !(p.matchId === matchId && normalizeName(p.name) === key));
  state.extraPredictions.push({ matchId, name: cleanName, home: homeGoals, away: awayGoals, savedAt: new Date().toISOString() });
  saveState();
  render();
  showToast(`Prediction saved for ${cleanName}`);
}

function setResult(matchId, home, away) {
  const homeGoals = Number(home);
  const awayGoals = Number(away);
  if (!Number.isInteger(homeGoals) || !Number.isInteger(awayGoals) || homeGoals < 0 || awayGoals < 0) {
    return showToast("Please enter valid result goals.");
  }
  state.resultOverrides[matchId] = { home: homeGoals, away: awayGoals, savedAt: new Date().toISOString() };
  saveState();
  render();
  showToast("Result saved. Points updated.");
}

function exportData() {
  const data = {
    exportedAt: new Date().toISOString(),
    note: "Import this JSON in the World Cup Prediction League site.",
    predictions: state.extraPredictions,
    results: state.resultOverrides
  };
  const json = JSON.stringify(data, null, 2);
  navigator.clipboard?.writeText(json).then(
    () => showToast("Export JSON copied to clipboard."),
    () => showToast("Export JSON created below.")
  );
  els.importText.value = json;
}

function importData(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return showToast("Invalid JSON.");
  }
  state.extraPredictions = Array.isArray(parsed.predictions) ? parsed.predictions : [];
  state.resultOverrides = parsed.results && typeof parsed.results === "object" ? parsed.results : {};
  saveState();
  render();
  showToast("Data imported.");
}

function resetLocalData() {
  if (!confirm("Reset all predictions/results saved on this browser?")) return;
  state = { extraPredictions: [], resultOverrides: {} };
  saveState();
  render();
  showToast("Local data reset.");
}

function formatPoints(points) {
  return Number.isInteger(points) ? String(points) : points.toFixed(1);
}

function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "long" });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

let toastTimer;
function showToast(message) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add("show");
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2600);
}

els.resultForm.addEventListener("submit", event => {
  event.preventDefault();
  setResult(els.resultMatch.value, els.resultHome.value, els.resultAway.value);
  els.resultForm.reset();
});

els.exportBtn.addEventListener("click", exportData);
els.importForm.addEventListener("submit", event => {
  event.preventDefault();
  importData(els.importText.value);
});
els.resetBtn.addEventListener("click", resetLocalData);
els.installHintBtn.addEventListener("click", () => showToast("Upload these files to a GitHub repo and enable GitHub Pages."));

document.querySelectorAll(".chip").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    activeFilter = button.dataset.filter;
    render();
  });
});

render();
