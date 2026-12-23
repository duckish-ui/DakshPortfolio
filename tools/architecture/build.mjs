// Lays out every diagram top to bottom, so it reads the same on a phone, and writes site/architecture.html.
import ELK from "elkjs/lib/elk.bundled.js";
import { readFileSync, writeFileSync } from "node:fs";
import projects from "./content.mjs";

const elk = new ELK();
const T = 13, S = 11, CW = 0.602;                        // title and note size, JetBrains Mono character width
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const lines = (s) => (s ? s.split("\n") : []);
const n1 = (v) => Math.round(v * 10) / 10;

function sizeOf([title, note, kind]) {
  const t = lines(title), n = lines(note);
  const w = Math.max(...t.map((l) => l.length * T * CW), ...n.map((l) => l.length * S * CW)) + 26;
  return { width: Math.ceil(Math.max(w, 84)), height: t.length * 17 + n.length * 14 + 19 + (kind === "store" ? 9 : 0) };
}

async function layout(d) {
  const node = (id) => ({ id, ...sizeOf(d.nodes[id]) });
  const opts = {
    "elk.algorithm": "layered", "elk.direction": "DOWN", "elk.edgeRouting": "ORTHOGONAL",
    "elk.layered.spacing.nodeNodeBetweenLayers": "26",
    "elk.spacing.nodeNode": "16", "elk.spacing.edgeNode": "14", "elk.spacing.edgeEdge": "12",
    "elk.layered.spacing.edgeNodeBetweenLayers": "14", "elk.spacing.edgeLabel": "4",
    "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX", "elk.padding": "[top=6,left=6,bottom=6,right=6]",
    "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
  };
  const children = Object.keys(d.nodes).map(node);
  const edges = d.edges.map(([a, b, label], i) => {
    const l = lines(label), num = /^\d$/.test(label ?? "");
    return { id: "e" + i, sources: [a], targets: [b],
      labels: label ? [{ text: label, width: num ? 18 : Math.max(...l.map((x) => x.length)) * S * CW + 8, height: num ? 18 : l.length * 13 + 4,
        layoutOptions: { "elk.edgeLabels.inline": "true" } }] : [] };
  });
  return elk.layout({ id: "root", layoutOptions: opts, children, edges });
}

function draw(d, g, id) {
  const out = [], tags = [], pos = new Map(g.children.map((c) => [c.id, c]));
  // Shaded boxes: drawn around their members, with room for the name on top.
  for (const [name, ids] of Object.entries(d.groups ?? {})) {
    const m = ids.map((i) => pos.get(i)), x = Math.min(...m.map((c) => c.x)) - 12, y = Math.min(...m.map((c) => c.y)) - 26;
    const w = Math.max(...m.map((c) => c.x + c.width)) + 12 - x, h = Math.max(...m.map((c) => c.y + c.height)) + 12 - y;
    for (const c of g.children) if (!ids.includes(c.id) && c.x < x + w && c.x + c.width > x && c.y < y + h && c.y + c.height > y) problems.push(`${id}: box "${name}" covers ${c.id}`);
    out.push(`<rect class="d-group" x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="10"/>`);
    tags.push(`<text class="d-glabel" x="${n1(x + 10)}" y="${n1(y + 16)}">${esc(name)}</text>`);
    g.x0 = Math.min(g.x0 ?? 0, x - 2); g.x1 = Math.max(g.x1 ?? g.width, x + w + 2); g.y0 = Math.min(g.y0 ?? 0, y - 2); g.y1 = Math.max(g.y1 ?? g.height, y + h + 2);
  }
  const labels = [];
  for (const e of g.edges) {
    const spec = d.edges[+e.id.slice(1)], dash = /dashed|back/.test(spec[3]) ? " d-dash" : "", both = /both|back/.test(spec[3]) ? ` marker-start="url(#${id}-a)"` : "";
    // Inline labels split an edge into sections, so join them into one line.
    const pts = e.sections.flatMap((s) => [s.startPoint, ...(s.bendPoints ?? []), s.endPoint]).map((p) => [p.x, p.y]);
    for (let i = 1; i < pts.length; i++) {
      const [x1, x2] = [pts[i - 1][0], pts[i][0]].sort((m, n) => m - n), [y1, y2] = [pts[i - 1][1], pts[i][1]].sort((m, n) => m - n);
      if (x2 - x1 > 0.5 && y2 - y1 > 0.5) problems.push(`${id}: slanted line ${spec[0]} to ${spec[1]}`);
      for (const c of g.children) if (x1 < c.x + c.width - 1 && x2 > c.x + 1 && y1 < c.y + c.height - 1 && y2 > c.y + 1) problems.push(`${id}: line ${spec[0]} to ${spec[1]} crosses ${c.id}`);
    }
    let p = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i], nx = pts[i + 1];
      if (!nx) { p += `L${n1(x)} ${n1(y)}`; continue; }
      const [a, b] = pts[i - 1], r1 = Math.min(6, Math.hypot(x - a, y - b) / 2, Math.hypot(nx[0] - x, nx[1] - y) / 2);
      const u = [Math.sign(x - a), Math.sign(y - b)], v = [Math.sign(nx[0] - x), Math.sign(nx[1] - y)];
      p += `L${n1(x - u[0] * r1)} ${n1(y - u[1] * r1)}Q${n1(x)} ${n1(y)} ${n1(x + v[0] * r1)} ${n1(y + v[1] * r1)}`;
    }
    out.push(`<path class="d-edge${dash}" d="${p}" ${spec[3] === "back" ? "" : ` marker-end="url(#${id}-a)"`}${both}/>`);
    for (const l of e.labels ?? []) {
      const { x, y } = l, cx = n1(x + l.width / 2);
      if (/^\d$/.test(l.text)) labels.push(`<circle class="d-num" cx="${cx}" cy="${n1(y + 9)}" r="9"/><text class="d-numt" x="${cx}" y="${n1(y + 13)}">${l.text}</text>`);
      else labels.push(`<rect class="d-lbg" x="${n1(x)}" y="${n1(y)}" width="${n1(l.width)}" height="${n1(l.height)}"/>` + lines(l.text).map((t, i) => `<text class="d-label" x="${cx}" y="${n1(y + 12 + i * 13)}">${esc(t)}</text>`).join(""));
    }
  }
  for (const [nid, [title, note, kind = "code"]] of Object.entries(d.nodes)) {
    const { x, y, width: w, height: h } = pos.get(nid), cx = n1(x + w / 2), store = kind === "store";
    const X = n1(x), Y = n1(y), b = n1(y + h);
    out.push(store
      ? `<path class="d-node d-store" d="M${X} ${n1(y + 6)}v${h - 12}a${w / 2} 6 0 0 0 ${w} 0v${12 - h}"/><ellipse class="d-node d-store" cx="${cx}" cy="${n1(y + 6)}" rx="${w / 2}" ry="6"/>`
      : `<rect class="d-node d-${kind}" x="${X}" y="${Y}" width="${w}" height="${h}" rx="${kind === "user" ? Math.min(18, h / 2) : 6}"/>`);
    let ty = y + 23 - 2 + (store ? 8 : 0);
    for (const t of lines(title)) { out.push(`<text class="d-title" x="${cx}" y="${n1(ty)}">${esc(t)}</text>`); ty += 17; }
    ty -= 2;
    for (const t of lines(note)) { out.push(`<text class="d-note" x="${cx}" y="${n1(ty)}">${esc(t)}</text>`); ty += 14; }
  }
  const x0 = Math.floor(g.x0 ?? 0), y0 = Math.floor(g.y0 ?? 0), W = Math.ceil(g.x1 ?? g.width) - x0, H = Math.ceil(g.y1 ?? g.height) - y0;
  return `<svg viewBox="${x0} ${y0} ${W} ${H}" style="width:${W}px;min-width:${Math.round(W * 0.8)}px" role="img" aria-label="${esc(d.alt)}"><defs><marker id="${id}-a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="d-arrow" d="M0 0L8 4L0 8z"/></marker></defs>${out.join("")}${labels.join("")}${tags.join("")}</svg>`;
}

const problems = [], sections = [];
for (const p of projects) {
  let h = `  <section class="arch" id="${p.id}">\n    <h2 class="a-name"><a href="#${p.id}">${esc(p.name)}</a>${p.tag ? ` <span>${esc(p.tag)}</span>` : ""}</h2>\n    <p class="a-what">${esc(p.what)}</p>\n`;
  for (const [i, d] of p.diagrams.entries()) {
    for (const [a, b] of d.edges) if (!d.nodes[a] || !d.nodes[b]) throw new Error(`${p.id}: bad edge ${a} -> ${b}`);
    const g = await layout(d), id = `${p.id}-${i}`;
    console.log(id.padEnd(20), `${Math.ceil(g.width)}x${Math.ceil(g.height)}`);
    h += `    <figure>\n      <figcaption>${esc(d.title)}</figcaption>\n      <div class="a-draw">${draw(d, g, id)}</div>\n      <ol>${d.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>\n    </figure>\n`;
  }
  h += `    <h3>why it's built this way</h3>\n    <dl>${p.why.map(([w, g, c]) => `<div><dt>${esc(w)}</dt><dd>${esc(g)}</dd><dd class="a-cost"><b>cost:</b> ${esc(c)}</dd></div>`).join("")}</dl>\n`;
  h += `    <h3>what i'd do next</h3>\n    <ul>${p.next.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>\n  </section>`;
  sections.push(h);
}
const nav = projects.map((p) => `<a href="#${p.id}">${esc(p.name.split(" · ")[0])}</a>`).join("");
const page = readFileSync(new URL("template.html", import.meta.url), "utf8").replace("{{nav}}", () => nav).replace("{{sections}}", () => sections.join("\n\n"));
writeFileSync(new URL("../../site/architecture.html", import.meta.url), page);
if (problems.length) { console.error(problems.join("\n")); process.exitCode = 1; } else console.log("no overlaps");
