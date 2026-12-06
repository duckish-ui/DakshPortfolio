// Live chess.com stats (public API, no token). The HTML already holds a
// snapshot, so the table still reads fine if this request fails.
(function () {
  const table = document.getElementById("chessStats");
  if (!table) return;
  fetch("https://api.chess.com/pub/player/cryingwolf2009/stats")
    .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(stats => {
      table.querySelectorAll("tr[data-mode]").forEach(row => {
        const s = stats[row.dataset.mode];
        if (!s) return;
        const cell = cls => row.querySelector(cls);
        const set = (cls, v) => { if (v != null && cell(cls)) cell(cls).textContent = v; };
        if (row.dataset.mode === "tactics") {
          set(".now", s.highest && s.highest.rating);
          set(".peak", s.highest && s.highest.rating);
          const rush = stats.puzzle_rush && stats.puzzle_rush.best;
          if (rush) set(".rec", `puzzle rush best ${rush.score}`);
          return;
        }
        set(".now", s.last && s.last.rating);
        if (s.best) {
          const peak = cell(".peak");
          peak.textContent = "";
          const a = document.createElement("a");
          a.href = s.best.game; a.target = "_blank"; a.rel = "noopener";
          a.textContent = s.best.rating;
          peak.append(a);
        }
        if (s.record) {
          const { win, loss, draw } = s.record;
          set(".rec", `${win} / ${loss} / ${draw}`);
          set(".games", (win + loss + draw).toLocaleString());
        }
      });
    })
    .catch(() => {});
})();
