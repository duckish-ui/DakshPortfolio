// GitHub activity: contribution calendar (public contributions API, no token)
// and the most recently pushed public repos (GitHub REST API).
(function () {
  const USER = "duckish-ui";

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  const ago = iso => {
    const days = Math.floor((Date.now() - new Date(iso)) / 86400000);
    if (days < 1) return "updated today";
    if (days === 1) return "updated yesterday";
    if (days < 30) return `updated ${days} days ago`;
    const m = Math.floor(days / 30);
    return `updated ${m} month${m === 1 ? "" : "s"} ago`;
  };

  // Contribution calendar: one column per week, Sunday on top.
  fetch(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`)
    .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(data => {
      const days = data.contributions;
      const total = data.total && data.total.lastYear != null
        ? data.total.lastYear
        : days.reduce((s, d) => s + d.count, 0);
      document.getElementById("ghTotal").textContent = `${total.toLocaleString()} contributions in the last year`;

      const cal = document.getElementById("ghCal");
      const months = document.getElementById("ghMonths");
      const lead = new Date(days[0].date + "T12:00:00").getDay();
      for (let i = 0; i < lead; i++) cal.append(el("span", "gh-day gh-pad"));
      let lastMonth = -1;
      days.forEach((d, i) => {
        const date = new Date(d.date + "T12:00:00");
        const cell = el("span", `gh-day lv${d.level}`);
        cell.title = `${d.count} contribution${d.count === 1 ? "" : "s"} on ${date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}`;
        cal.append(cell);
        if (date.getDay() === 0 && date.getMonth() !== lastMonth && date.getDate() <= 7) {
          const m = el("span", null, date.toLocaleDateString([], { month: "short" }).toLowerCase());
          m.style.gridColumnStart = Math.floor((i + lead) / 7) + 1;
          months.append(m);
          lastMonth = date.getMonth();
        }
      });
    })
    .catch(() => {
      document.getElementById("ghTotal").innerHTML =
        `couldn't load the calendar right now. see it on <a href="https://github.com/${USER}" target="_blank" rel="noopener">github ↗</a>`;
    });

  // Recently pushed public repos (forks left out).
  fetch(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=20`)
    .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(repos => {
      const list = document.getElementById("ghRepos");
      list.textContent = "";
      repos.filter(r => !r.fork).slice(0, 8).forEach(r => {
        const item = el("div", "repo");
        const a = el("a", "repo-name", r.name);
        a.href = r.html_url; a.target = "_blank"; a.rel = "noopener";
        item.append(a);
        if (r.description) item.append(el("p", "repo-desc", r.description));
        item.append(el("p", "repo-meta", [r.language && r.language.toLowerCase(), ago(r.pushed_at)].filter(Boolean).join(" · ")));
        list.append(item);
      });
    })
    .catch(() => {
      document.getElementById("ghRepos").innerHTML =
        `<p class="note">couldn't load repos right now. see them on <a href="https://github.com/${USER}?tab=repositories" target="_blank" rel="noopener">github ↗</a></p>`;
    });
})();
