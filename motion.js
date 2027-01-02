/* One-time entrance for content as it first loads.
   Searching, sorting and filtering do not replay it. */
(() => {
  const groups = [
    ["#news", ".story"],
    ["#info", ".info-card"],
    [".panel", ".player:not(.leaderboard-header), .announcement, .download-item, .record-track-section"],
    [".round-list", ".round-entry"],
    ["#community-photos", ".shot"]
  ];
  groups.forEach(([root, items]) => {
    document.querySelectorAll(root).forEach(box => {
      const run = () => {
        const found = box.querySelectorAll(items);
        if (!found.length) return false;
        [...found].slice(0, 14).forEach((el, i) => {
          el.style.setProperty("--i", i);
          el.classList.add("enter");
          el.addEventListener("animationend", () => el.classList.remove("enter"), { once: true });
        });
        return true;
      };
      if (run()) return;
      const watch = new MutationObserver(() => { if (run()) watch.disconnect(); });
      watch.observe(box, { childList: true, subtree: true });
    });
  });
})();
