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

  document.querySelectorAll("[data-scroll]").forEach(button => {
    button.addEventListener("click", () => {
      box.scrollBy({ left: Number(button.dataset.scroll) * box.clientWidth * 0.8 });
    });
  });

  fetch(BASE + "community.json?v=" + Date.now(), { cache: "no-store" })
    .then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
    .then(data => {
      const photos = (data.photos || []).filter(p => p.image);
      if (!photos.length) return empty("No community photos yet. Check back soon.");
      box.replaceChildren(...photos.map(shot));
    })
    .catch(() => empty("Community photos could not be loaded."));
})();
