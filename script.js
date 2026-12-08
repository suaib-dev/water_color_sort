// Conditionally load popover polyfill only when native support is missing
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js");
}

// Responsive site navigation: switches between popover and inline layout by measuring fit
(() => {
  const header = document.querySelector(".site-header");
  const inner = header?.querySelector(".header-inner");
  const menu = document.getElementById("site-menu");
  if (!header || !inner || !menu) return;

  let lastHeaderWidth = 0;

  const updateNavLayout = (forceMeasure = false) => {
    const headerWidth = header.clientWidth;
    const isCurrentlyWide = header.classList.contains("is-wide");

    // Avoid thrashing while collapsed unless the header grew or measurement is forced
    if (!forceMeasure && !isCurrentlyWide && headerWidth <= lastHeaderWidth) {
      return;
    }
    lastHeaderWidth = headerWidth;

    const wasOpen = !isCurrentlyWide && menu.matches(":popover-open");

    header.classList.add("is-measuring");
    if (wasOpen) {
      menu.hidePopover();
    }

    header.classList.add("is-wide");
    menu.removeAttribute("popover");

    const fitsInline = inner.scrollWidth <= inner.clientWidth;
    if (!fitsInline) {
      header.classList.remove("is-wide");
      menu.setAttribute("popover", "auto");
      if (wasOpen) {
        menu.showPopover();
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove("is-measuring");
    });
  };

  const observer = new ResizeObserver(() => updateNavLayout(false));
  observer.observe(header);
  observer.observe(menu);

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => updateNavLayout(true));
  }
  updateNavLayout(true);
})();

// Interactive 3-tube color sort preview on the home page
(() => {
  const stage = document.getElementById("tubes-stage");
  const statusEl = document.getElementById("demo-status");
  const resetBtn = document.getElementById("demo-reset");
  const symbolsBtn = document.getElementById("demo-symbols");
  if (!stage || !statusEl || !resetBtn || !symbolsBtn) return;

  const CAPACITY = 4;
  const COLOR_META = {
    yellow: { label: "Yellow", symbol: "A" },
    blue: { label: "Blue", symbol: "D" },
  };

  const initialState = () => [
    ["yellow", "blue", "yellow", "blue"],
    ["blue", "yellow", "blue", "yellow"],
    [],
  ];

  let tubes = initialState();
  let selectedIndex = null;
  let moves = 0;

  const isSolvedTube = (tube) =>
    tube.length === CAPACITY && tube.every((c) => c === tube[0]);

  const isBoardWon = () =>
    tubes.every((tube) => tube.length === 0 || isSolvedTube(tube));

  const describeTube = (tube, idx) => {
    if (tube.length === 0) return `Tube ${idx + 1}, empty`;
    const layers = tube.map((c) => COLOR_META[c].label).join(", ");
    return `Tube ${idx + 1}, bottom to top: ${layers}`;
  };

  const render = () => {
    const buttons = stage.querySelectorAll(".tube-btn");
    buttons.forEach((btn, idx) => {
      const tube = tubes[idx];
      btn.setAttribute("aria-pressed", String(selectedIndex === idx));
      btn.setAttribute("aria-label", describeTube(tube, idx));
      btn.classList.toggle("is-solved", isSolvedTube(tube));
      btn.replaceChildren(
        ...tube.map((color) => {
          const layer = document.createElement("span");
          layer.className = "liquid-layer";
          layer.dataset.color = color;

          const sym = document.createElement("span");
          sym.className = "liquid-symbol";
          sym.setAttribute("aria-hidden", "true");
          sym.textContent = COLOR_META[color].symbol;

          layer.appendChild(sym);
          return layer;
        })
      );
    });
  };

  const tryPour = (fromIdx, toIdx) => {
    const src = tubes[fromIdx];
    const dst = tubes[toIdx];
    if (src.length === 0 || dst.length >= CAPACITY) return false;

    const topColor = src[src.length - 1];
    if (dst.length > 0 && dst[dst.length - 1] !== topColor) return false;

    let poured = 0;
    while (
      src.length > 0 &&
      src[src.length - 1] === topColor &&
      dst.length < CAPACITY
    ) {
      dst.push(src.pop());
      poured += 1;
    }

    moves += 1;
    if (isBoardWon()) {
      statusEl.textContent = `Sorted in ${moves} moves! Tap Reset to play again.`;
    } else {
      statusEl.textContent = `Poured ${poured} ${COLOR_META[topColor].label} layer${poured > 1 ? "s" : ""} into Tube ${toIdx + 1}.`;
    }
    return true;
  };

  stage.addEventListener("click", (event) => {
    const btn = event.target.closest(".tube-btn");
    if (!btn) return;
    const idx = Number(btn.dataset.tube);
    if (Number.isNaN(idx)) return;

    if (selectedIndex === null) {
      if (tubes[idx].length === 0) {
        statusEl.textContent = `Tube ${idx + 1} is empty. Select a tube with liquid first.`;
        return;
      }
      selectedIndex = idx;
      statusEl.textContent = `Tube ${idx + 1} selected. Choose a destination tube.`;
    } else if (selectedIndex === idx) {
      selectedIndex = null;
      statusEl.textContent = "Selection cleared. Tap a tube to pour.";
    } else {
      const poured = tryPour(selectedIndex, idx);
      if (!poured) {
        statusEl.textContent =
          "Cannot pour there. Top colors must match or the target must be empty.";
      }
      selectedIndex = null;
    }
    render();
  });

  resetBtn.addEventListener("click", () => {
    tubes = initialState();
    selectedIndex = null;
    moves = 0;
    statusEl.textContent = "Puzzle reset. Tap any filled tube to start pouring.";
    render();
  });

  symbolsBtn.addEventListener("click", () => {
    const enabled = symbolsBtn.getAttribute("aria-pressed") === "true";
    const next = !enabled;
    symbolsBtn.setAttribute("aria-pressed", String(next));
    stage.classList.toggle("show-symbols", next);
  });

  render();
})();
