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
        const set = (cls, v) => { if (v != null) row.querySelector(cls).textContent = v; };
        if (row.dataset.mode === "tactics") {
          set(".now", s.highest && s.highest.rating);
          set(".peak", s.highest && s.highest.rating);
          const rush = stats.puzzle_rush && stats.puzzle_rush.best;
          if (rush) set(".rec", `rush best ${rush.score}`);
          return;
        }
        set(".now", s.last && s.last.rating);
        set(".peak", s.best && s.best.rating);
        if (s.record) set(".rec", `${s.record.win} / ${s.record.loss} / ${s.record.draw}`);
      });
    })
    .catch(() => {});
})();
