/* Community photos: the scrolling strip on the home page and the Community page.
   Photos and credits are managed in editor.html. */
(() => {
  const BASE = "https://raw.githubusercontent.com/brannygpbikes-web/gpbikes_academy/main/";
  const box = document.getElementById("community-photos");
  if (!box) return;

  const empty = text => {
    const p = document.createElement("p");
    p.className = "community-empty";
    p.textContent = text;
    box.replaceChildren(p);
  };

  function shot(photo) {
    const figure = document.createElement("figure");
    figure.className = "shot";
    const img = document.createElement("img");
    img.src = new URL(photo.image, BASE).href;
    img.alt = photo.credit ? "Community photo by " + photo.credit : "Community photo";
    img.loading = "lazy";
    const caption = document.createElement("figcaption");
    caption.textContent = photo.credit ? "Photo by " + photo.credit : "";
    figure.append(img, caption);
    return figure;
  }

  /* The home page strip drifts slowly, loops, and can be swiped or nudged with the side arrows. */
  function startTrain() {
    const originals = [...box.children];
    const arrows = [...document.querySelectorAll(".train-arrow")];
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const SPEED = 18; /* pixels per second */
    let loop = 0, pos = 0, last = 0, pausedUntil = 0, hovering = false;

    function build() {
      box.querySelectorAll(".clone").forEach(c => c.remove());
      loop = 0;
      const end = originals[originals.length - 1];
      const moves = end.offsetLeft + end.offsetWidth - originals[0].offsetLeft > box.clientWidth + 1;
      arrows.forEach(a => { a.hidden = !moves; });
      if (!moves) return;
      originals.forEach(el => {
        const copy = el.cloneNode(true);
        copy.classList.add("clone");
        copy.classList.remove("enter");
        copy.setAttribute("aria-hidden", "true");
        box.append(copy);
      });
      loop = box.children[originals.length].offsetLeft - originals[0].offsetLeft;
      pos = box.scrollLeft;
    }

    const pause = ms => { pausedUntil = Math.max(pausedUntil, performance.now() + ms); };

    function tick(now) {
      const step = Math.min(now - (last || now), 100) / 1000;
      last = now;
      if (loop && !still.matches && !hovering && now > pausedUntil) {
        if (Math.abs(box.scrollLeft - pos) > 2) pos = box.scrollLeft;
        pos = (pos + SPEED * step) % loop;
        box.scrollLeft = pos;
      }
      requestAnimationFrame(tick);
    }

    const wrap = box.parentElement;
    wrap.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") hovering = true; });
    wrap.addEventListener("pointerleave", () => { hovering = false; });
    ["touchstart", "touchmove", "touchend", "wheel", "pointerdown", "keydown"].forEach(type =>
      box.addEventListener(type, () => pause(3000), { passive: true }));

    arrows.forEach(button => button.addEventListener("click", () => {
      const direction = Number(button.dataset.scroll);
      pause(3000);
      if (loop && direction < 0 && box.scrollLeft < box.clientWidth * 0.6) box.scrollLeft += loop;
      if (loop && direction > 0 && box.scrollLeft >= loop) box.scrollLeft -= loop;
      box.scrollBy({ left: direction * box.clientWidth * 0.6, behavior: "smooth" });
    }));

    let width = window.innerWidth;
    window.addEventListener("resize", () => {
      if (window.innerWidth !== width) { width = window.innerWidth; build(); }
    });
    new MutationObserver((_, watch) => {
      if (!box.offsetParent) return;
      watch.disconnect();
      build();
    }).observe(document.getElementById("community-strip"), { attributes: true });
    build();
    requestAnimationFrame(tick);
  }

  fetch(BASE + "community.json?v=" + Date.now(), { cache: "no-store" })
    .then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
    .then(data => {
      const photos = (data.photos || []).filter(p => p.image);
      if (!photos.length) return empty("No community photos yet. Check back soon.");
      box.replaceChildren(...photos.map(shot));
      if (box.classList.contains("train")) startTrain();
    })
    .catch(() => empty("Community photos could not be loaded."));
})();
