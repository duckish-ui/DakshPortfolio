// ASCII Sather Tower (the Campanile), drawn procedurally and filled with
// math and CS formulas. A few characters flicker each tick.
(function () {
  const el = document.getElementById("art");
  if (!el) return;

  const COLS = 41, ROWS = 47, C = 20;
  const FORMULAS = [
    "e^(iπ)+1=0", "∇f(x)=0", "O(n log n)", "Σ1/n²=π²/6", "Ax=b", "det(A−λI)=0",
    "T(n)=2T(n/2)+n", "∀ε>0 ∃δ>0", "P(A|B)", "∫f(x)dx", "a²+b²=c²", "λx.x",
    "gcd(a,b)", "f'(x)", "θ←θ−η∇L", "lim n→∞", "2^n", "σ(z)", "E[X]", "go bears",
  ];
  const STREAM = [...(FORMULAS.join(" · ") + " · ")];

  // Is cell (r, q) part of the tower? dx is the column offset from the centre line.
  function solid(r, q) {
    const dx = q - C, a = Math.abs(dx);
    if (r <= 1) return a === 0;                            // finial
    if (r <= 9) return a <= Math.round((r - 1) * 1.0);     // pyramid roof
    if (r === 10) return a <= 9;                           // cornice
    if (r <= 18) {                                         // belfry with arched openings
      if (a > 8) return false;
      const open = r >= 13 ? a >= 2 && a <= 6 && a !== 4 : r === 12 && (a === 3 || a === 5);
      return !open;
    }
    if (r === 19) return a <= 9;                           // cornice
    if (r <= 25) {                                         // clock face
      if (a > 7) return false;
      const d = Math.hypot(dx / 2, r - 22);                // cells are ~2x taller than wide
      return !(d > 1.6 && d < 2.6) || (dx === 0 && r === 22);
    }
    if (r <= 40) {                                         // shaft with pilaster slits
      if (a > 7) return false;
      return !(a === 4 && r >= 27 && r <= 38);
    }
    if (r === 41) return a <= 8;                           // cornice
    if (r <= 46) {                                         // base with door
      if (a > 10) return false;
      return !(a <= 1 && r >= 43);
    }
    return false;
  }

  let k = 0;
  const base = [];
  for (let r = 0; r < ROWS; r++)
    for (let q = 0; q < COLS; q++)
      base.push(solid(r, q) ? STREAM[k++ % STREAM.length] : " ");
  for (let i = 0; i < base.length; i++) if (base[i] === " " && solid(Math.floor(i / COLS), i % COLS)) base[i] = "·";

  const glyphs = [...new Set(STREAM)].filter(ch => ch !== " ");
  function frame() {
    let out = "";
    for (let r = 0; r < ROWS; r++) {
      for (let q = 0; q < COLS; q++) {
        const ch = base[r * COLS + q];
        out += ch !== " " && Math.random() < 0.04 ? glyphs[Math.floor(Math.random() * glyphs.length)] : ch;
      }
      out += "\n";
    }
    el.textContent = out;
  }
  frame();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(frame, 140);
})();
