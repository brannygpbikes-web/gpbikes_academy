/* Emoji reactions for announcements.
   Paste your Cloudflare Worker address between the quotes below, e.g.
   const API = "https://gpbikes-reactions.yourname.workers.dev";
   While it is empty, no reaction buttons are shown. */
(() => {
  const API = "";
  const EMOJI = ["👍", "🔥", "😂", "❤️", "😮"];
  const LABELS = { "👍": "Like", "🔥": "Fire", "😂": "Funny", "❤️": "Love", "😮": "Wow" };
  const STORAGE_KEY = "gpbikes-reactions";

  /* Must match the same function in the Worker */
  function idFor(a) {
    return ((a.date || "") + " " + (a.title || "")).toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);
  }

  const style = document.createElement("style");
  style.textContent = `
    .reactions { display:flex; flex-wrap:wrap; gap:8px; margin-top:20px; }
    .reaction { display:inline-flex; align-items:center; gap:8px; padding:7px 12px; background:none; border:1px solid #191919; color:#ffffff; font:inherit; cursor:pointer; }
    .reaction:hover, .reaction:focus-visible { background:#191919; outline:none; }
    .reaction[aria-pressed="true"] { background:#191919; border-color:#ff0000; }
    .reaction-emoji { font-size:17px; line-height:1; }
    .reaction-count { min-width:1ch; font-size:13px; font-weight:bold; }
    .reaction:disabled { cursor:wait; }`;
  document.head.append(style);

  let countsPromise = null;
  function loadCounts() {
    if (!countsPromise) {
      countsPromise = fetch(API + "/counts", { cache: "no-store" })
        .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .catch(() => null);
    }
    return countsPromise;
  }
  const readMine = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch (e) { return {}; } };
  const writeMine = m => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(m)); } catch (e) {} };

  async function mount(parent, id) {
    if (!API || !id) return;
    const all = await loadCounts();
    if (!all) return;                       /* backend unreachable: show nothing */
    const counts = all[id] || (all[id] = {});
    const mine = readMine();

    const row = document.createElement("div");
    row.className = "reactions";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "Reactions");

    EMOJI.forEach(emoji => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "reaction";
      const icon = document.createElement("span");
      icon.className = "reaction-emoji";
      icon.textContent = emoji;
      const number = document.createElement("span");
      number.className = "reaction-count";
      button.append(icon, number);

      const draw = () => {
        const on = !!mine[id + "|" + emoji];
        const n = counts[emoji] || 0;
        number.textContent = n > 0 ? String(n) : "";
        button.setAttribute("aria-pressed", String(on));
        button.setAttribute("aria-label", LABELS[emoji] + (n ? ", " + n : "") + (on ? ", selected" : ""));
      };
      draw();

      button.addEventListener("click", async () => {
        const key = id + "|" + emoji, turnOn = !mine[key];
        const before = counts[emoji] || 0;
        button.disabled = true;
        mine[key] = turnOn ? 1 : 0;
        counts[emoji] = Math.max(0, before + (turnOn ? 1 : -1));
        draw();
        try {
          const res = await fetch(API + "/react", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, emoji, on: turnOn })
          });
          if (!res.ok) throw new Error("HTTP " + res.status);
          const data = await res.json();
          if (data && data.counts) Object.assign(counts, data.counts);
          if (!turnOn) delete mine[key];
          writeMine(mine);
        } catch (e) {
          mine[key] = turnOn ? 0 : 1;       /* put it back as it was */
          counts[emoji] = before;
        }
        button.disabled = false;
        draw();
      });
      row.append(button);
    });
    parent.append(row);
  }

  window.Reactions = { mount, idFor };
})();
