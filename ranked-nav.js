(() => {
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const START_YEAR = 2026;
  const START_MONTH = 10; // November (0-indexed)
  const RAW_BASE = "https://raw.githubusercontent.com/brannygpbikes-web/gpbikes_academy/main/";

  function monthKey(year, monthIndex) {
    const d = new Date(Date.UTC(year, monthIndex, 1));
    return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0");
  }

  function monthLabel(year, monthIndex) {
    const d = new Date(Date.UTC(year, monthIndex, 1));
    return MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear();
  }

  function buildPeriod(startYear, startMonth) {
    const start = monthKey(startYear, startMonth);
    const end = monthKey(startYear, startMonth + 2);
    return {
      id: start + "_" + end,
      start,
      end,
      label: monthLabel(startYear, startMonth) + " \u2013 " + monthLabel(startYear, startMonth + 2)
    };
  }

  function currentLondonYM() {
    const parts = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" }).split("-");
    return { year: Number(parts[0]), month: Number(parts[1]) - 1 };
  }

  function generateIntervals() {
    const now = currentLondonYM();
    const nowSerial = now.year * 12 + now.month;
    const periods = [];
    for (let offset = 0; ; offset += 3) {
      const serial = START_YEAR * 12 + START_MONTH + offset;
      if (serial > nowSerial) break;
      const y = Math.floor(serial / 12);
      const m = serial % 12;
      const period = buildPeriod(y, m);
      period.isCurrent = serial + 2 >= nowSerial;
      periods.push(period);
    }
    if (!periods.length) {
      const fallback = buildPeriod(START_YEAR, START_MONTH);
      fallback.isCurrent = true;
      periods.push(fallback);
    }
    return periods.reverse();
  }

  async function fetchArchivesManifest() {
    for (const url of [RAW_BASE + "archives.json?v=" + Date.now(), "./archives.json?v=" + Date.now()]) {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.ok) return await res.json();
      } catch (e) {}
    }
    return { periods: [] };
  }

  function mergePeriods(generated, manifest) {
    const byId = new Map();
    for (const p of generated) byId.set(p.id, { ...p });
    const extra = Array.isArray(manifest?.periods) ? manifest.periods : [];
    for (const item of extra) {
      if (!item || !item.id) continue;
      const existing = byId.get(item.id);
      byId.set(item.id, existing ? { ...existing, ...item } : { ...item });
    }
    return Array.from(byId.values()).sort((a, b) => {
      if (a.isCurrent && !b.isCurrent) return -1;
      if (!a.isCurrent && b.isCurrent) return 1;
      return String(b.start || b.id).localeCompare(String(a.start || a.id));
    });
  }

  function renderDropdown(periods) {
    const menu = document.querySelector(".nav-dropdown-menu");
    if (!menu) return;
    const params = new URLSearchParams(location.search);
    const activePeriodId = params.get("period");
    const onRanked = /(?:^|\/)ranked\.html$/i.test(location.pathname);

    menu.innerHTML = "";
    periods.forEach(p => {
      const a = document.createElement("a");
      a.href = p.isCurrent ? "./ranked.html" : "./ranked.html?period=" + encodeURIComponent(p.id);
      const text = document.createElement("span");
      text.textContent = p.label;
      a.append(text);
      if (p.isCurrent) {
        const tag = document.createElement("span");
        tag.className = "nav-dropdown-tag";
        tag.textContent = "Current";
        a.append(tag);
      }
      const isSelected = onRanked && (activePeriodId ? activePeriodId === p.id : p.isCurrent);
      if (isSelected) a.classList.add("active");
      menu.append(a);
    });

    if (periods.length <= 1) {
      const note = document.createElement("div");
      note.className = "nav-dropdown-note";
      const nextSerial = START_YEAR * 12 + START_MONTH + 3;
      const nextLabel = monthLabel(Math.floor(nextSerial / 12), nextSerial % 12);
      note.textContent = "3-month archive begins " + nextLabel;
      menu.append(note);
    }
  }

  const generated = generateIntervals();
  renderDropdown(generated);

  const ready = fetchArchivesManifest().then(manifest => {
    const merged = mergePeriods(generated, manifest);
    renderDropdown(merged);
    return { periods: merged, manifest };
  });

  window.GPB_PERIODS = {
    RAW_BASE,
    ready,
    getGenerated: () => generated
  };
})();
