/* Read state from URL hash and play presentation */
(function () {
  const TEMPLATES = window.SLIDE_TEMPLATES;
  const stage = document.getElementById("viewer-stage");
  const empty = document.getElementById("v-empty");
  const indicator = document.getElementById("v-indicator");

  function decodeState() {
    const hash = location.hash.replace(/^#/, "");
    const params = new URLSearchParams(hash);
    const data = params.get("d");
    if (!data) return null;
    try {
      const b64 = data.replace(/-/g, "+").replace(/_/g, "/");
      const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
      const bin = atob(b64 + pad);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const json = new TextDecoder().decode(bytes);
      return JSON.parse(json);
    } catch (e) {
      console.error("decode failed", e);
      return null;
    }
  }

  const state = decodeState();
  if (!state || !state.pages || !state.pages.length) {
    empty.hidden = false;
    return;
  }

  let index = 0;

  function applyInteractions(root, list) {
    (list || []).forEach((ix) => {
      const target = root.querySelector(`[data-elid="${ix.elid}"]`);
      if (!target || !ix.value) return;
      if (ix.kind === "enter") {
        target.classList.add("x-" + ix.value);
      } else if (ix.kind === "hover") {
        target.dataset.hover = ix.value;
      } else if (ix.kind === "click") {
        target.dataset.click = ix.value;
        if (ix.value === "link" && ix.url) target.dataset.link = ix.url;
        if (ix.value === "reveal") {
          const next = target.nextElementSibling;
          if (next) next.classList.add("reveal-target");
        }
        target.addEventListener("click", () => {
          if (ix.value === "link" && ix.url) {
            window.open(ix.url, "_blank", "noopener");
            return;
          }
          if (ix.value === "reveal") {
            target.classList.toggle("is-revealed");
            return;
          }
          target.classList.remove("x-clicked-" + ix.value);
          void target.offsetWidth;
          target.classList.add("x-clicked-" + ix.value);
        });
      }
    });
  }

  function render() {
    stage.innerHTML = "";
    const page = state.pages[index];
    const tpl = TEMPLATES[page.layout] || TEMPLATES.title;

    const frame = document.createElement("div");
    frame.className = "stage";
    const slide = tpl.render(page.data);
    window.tagElements(slide);
    frame.appendChild(slide);
    stage.appendChild(frame);

    applyInteractions(slide, page.interactions);
    indicator.textContent = `${index + 1} / ${state.pages.length}`;
  }

  function next() { if (index < state.pages.length - 1) { index++; render(); } }
  function prev() { if (index > 0) { index--; render(); } }

  document.getElementById("v-next").addEventListener("click", next);
  document.getElementById("v-prev").addEventListener("click", prev);
  document.getElementById("v-fullscreen").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") { e.preventDefault(); next(); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); }
    if (e.key === "Home") { index = 0; render(); }
    if (e.key === "End") { index = state.pages.length - 1; render(); }
    if (e.key === "f" || e.key === "F") { document.getElementById("v-fullscreen").click(); }
  });

  /* swipe support */
  let touchX = null;
  document.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; });
  document.addEventListener("touchend", (e) => {
    if (touchX == null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
    touchX = null;
  });

  render();
})();
