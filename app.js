/* Editor application
 * State model:
 *   { pages: [ { id, layout, data, interactions: [{ elid, kind, value }] } ] }
 *   kind: "enter" (load animation) | "hover" | "click"
 */
(function () {
  const TEMPLATES = window.SLIDE_TEMPLATES;
  const ORDER = window.SLIDE_TEMPLATES_ORDER;

  const $ = (sel) => document.querySelector(sel);
  const stage = $("#stage");
  const pageList = $("#page-list");
  const tplPicker = $("#template-picker");
  const contentEditor = $("#content-editor");
  const interactionEditor = $("#interaction-editor");
  const indicator = $("#page-indicator");

  const STORAGE_KEY = "slidemaker:state:v1";

  /* ---------- state ---------- */
  const state = loadState() || {
    pages: [makePage("title", { title: "내 프레젠테이션", subtitle: "부제를 입력하세요" })],
    currentIndex: 0,
  };

  function makePage(layout, data) {
    return {
      id: "p_" + Math.random().toString(36).slice(2, 9),
      layout,
      data: data || {},
      interactions: [],
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed.pages || !parsed.pages.length) return null;
      parsed.currentIndex = parsed.currentIndex || 0;
      return parsed;
    } catch (_) { return null; }
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  /* ---------- rendering ---------- */
  function currentPage() { return state.pages[state.currentIndex]; }

  function renderStage() {
    const page = currentPage();
    stage.innerHTML = "";
    const tpl = TEMPLATES[page.layout] || TEMPLATES.title;
    const slide = tpl.render(page.data);
    stage.appendChild(slide);

    /* tag elements so the inspector knows what targets exist */
    page.__elements = window.tagElements(slide);

    applyInteractions(slide, page.interactions, /*editor*/ true);
    indicator.textContent = `${state.currentIndex + 1} / ${state.pages.length}`;
  }

  function renderPageList() {
    pageList.innerHTML = "";
    state.pages.forEach((p, i) => {
      const tpl = TEMPLATES[p.layout];
      const li = document.createElement("li");
      if (i === state.currentIndex) li.classList.add("active");
      li.innerHTML = `
        <span class="pi-num">${i + 1}</span>
        <span class="pi-title"></span>
        <span class="pi-actions">
          <button class="icon-btn" data-act="up" title="위로">▲</button>
          <button class="icon-btn" data-act="down" title="아래로">▼</button>
          <button class="icon-btn" data-act="dup" title="복제">⎘</button>
          <button class="icon-btn" data-act="del" title="삭제">✕</button>
        </span>`;
      const title = li.querySelector(".pi-title");
      title.textContent = (p.data.title || tpl.label) + " · " + tpl.label;
      li.addEventListener("click", (e) => {
        if (e.target.closest("[data-act]")) return;
        state.currentIndex = i;
        rerenderAll();
      });
      li.querySelectorAll("[data-act]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          handlePageAction(i, btn.dataset.act);
        });
      });
      pageList.appendChild(li);
    });
  }

  function renderTemplatePicker() {
    tplPicker.innerHTML = "";
    const page = currentPage();
    ORDER.forEach((id) => {
      const tpl = TEMPLATES[id];
      const card = document.createElement("button");
      card.className = "template-card" + (page.layout === id ? " active" : "");
      card.title = tpl.label;
      const thumb = document.createElement("div");
      thumb.className = "thumb";
      thumb.appendChild(tpl.render(stubData(id)));
      card.appendChild(thumb);
      const lbl = document.createElement("span");
      lbl.textContent = tpl.label;
      card.appendChild(lbl);
      card.addEventListener("click", () => switchLayout(id));
      tplPicker.appendChild(card);
    });
  }

  function stubData(id) {
    switch (id) {
      case "title": return { title: "타이틀", subtitle: "부제" };
      case "section": return { title: "01", subtitle: "섹션" };
      case "bullets": return { title: "포인트", items: "하나\n둘\n셋" };
      case "twoCol": return { leftTitle: "왼쪽", rightTitle: "오른쪽", leftBody: "·", rightBody: "·" };
      case "quote": return { quote: "인용", author: "—" };
      case "imageText": return { title: "이미지", body: "설명" };
      case "hero": return { title: "히어로", subtitle: "·" };
      case "stats": return { title: "통계", stats: "100=A\n50=B\n25=C" };
      case "code": return { title: "코드", code: "hello()" };
      default: return {};
    }
  }

  function renderContentEditor() {
    const page = currentPage();
    const tpl = TEMPLATES[page.layout];
    contentEditor.innerHTML = "";
    tpl.fields.forEach((f) => {
      const wrap = document.createElement("label");
      wrap.className = "field";
      wrap.innerHTML = `<span>${f.label}</span>`;
      let input;
      if (f.type === "textarea") {
        input = document.createElement("textarea");
        input.rows = 4;
      } else {
        input = document.createElement("input");
        input.type = f.type === "url" ? "url" : "text";
      }
      if (f.placeholder) input.placeholder = f.placeholder;
      input.value = page.data[f.key] || "";
      input.addEventListener("input", () => {
        page.data[f.key] = input.value;
        renderStage();
        renderInteractionEditor();
        renderPageList();
        saveState();
      });
      wrap.appendChild(input);
      contentEditor.appendChild(wrap);
    });
  }

  const ENTER_OPTIONS = [
    { v: "", l: "(없음)" },
    { v: "fade-in", l: "페이드 인" },
    { v: "slide-up", l: "위로 슬라이드" },
    { v: "slide-left", l: "왼쪽에서" },
    { v: "zoom-in", l: "줌 인" },
    { v: "bounce", l: "바운스" },
    { v: "rotate", l: "회전" },
  ];
  const HOVER_OPTIONS = [
    { v: "", l: "(없음)" },
    { v: "lift", l: "들어올리기" },
    { v: "glow", l: "발광" },
    { v: "scale", l: "확대" },
    { v: "tilt", l: "기울기" },
    { v: "underline", l: "밑줄" },
  ];
  const CLICK_OPTIONS = [
    { v: "", l: "(없음)" },
    { v: "flash", l: "플래시" },
    { v: "shake", l: "흔들림" },
    { v: "pulse", l: "맥박" },
    { v: "spin", l: "회전" },
    { v: "reveal", l: "다음 요소 공개" },
    { v: "link", l: "링크 이동" },
  ];

  function renderInteractionEditor() {
    const page = currentPage();
    interactionEditor.innerHTML = "";
    const elements = page.__elements || [];
    if (!elements.length) {
      interactionEditor.innerHTML = `<p class="muted">편집할 요소가 없습니다.</p>`;
      return;
    }

    page.interactions.forEach((ix, idx) => {
      const row = document.createElement("div");
      row.className = "interaction-row";

      const elSel = makeSelect(
        elements.map((e) => ({ v: e.elid, l: `${e.tag}: ${e.preview}` })),
        ix.elid
      );
      const kindSel = makeSelect(
        [
          { v: "enter", l: "등장" },
          { v: "hover", l: "호버" },
          { v: "click", l: "클릭" },
        ],
        ix.kind
      );
      const valueSel = makeValueSelect(ix.kind, ix.value);

      const valueWrap = document.createElement("div");
      valueWrap.appendChild(valueSel);

      /* if click=link, show URL field */
      let urlInput = null;
      if (ix.kind === "click" && ix.value === "link") {
        urlInput = document.createElement("input");
        urlInput.type = "url";
        urlInput.placeholder = "https://...";
        urlInput.value = ix.url || "";
        urlInput.style.gridColumn = "1 / -1";
        urlInput.addEventListener("input", () => {
          ix.url = urlInput.value;
          saveState();
          renderStage();
        });
      }

      const del = document.createElement("button");
      del.className = "icon-btn";
      del.textContent = "✕";
      del.title = "삭제";

      elSel.addEventListener("change", () => { ix.elid = elSel.value; renderStage(); saveState(); });
      kindSel.addEventListener("change", () => {
        ix.kind = kindSel.value;
        ix.value = "";
        renderInteractionEditor(); renderStage(); saveState();
      });
      valueSel.addEventListener("change", () => {
        ix.value = valueSel.value;
        renderInteractionEditor(); renderStage(); saveState();
      });
      del.addEventListener("click", () => {
        page.interactions.splice(idx, 1);
        renderInteractionEditor(); renderStage(); saveState();
      });

      row.appendChild(elSel);
      row.appendChild(kindSel);
      row.appendChild(valueWrap);
      row.appendChild(del);
      if (urlInput) row.appendChild(urlInput);
      interactionEditor.appendChild(row);
    });

    const addBtn = document.createElement("button");
    addBtn.className = "btn small add-interaction";
    addBtn.textContent = "+ 인터랙션 추가";
    addBtn.addEventListener("click", () => {
      page.interactions.push({
        elid: elements[0].elid,
        kind: "enter",
        value: "fade-in",
      });
      renderInteractionEditor(); renderStage(); saveState();
    });
    interactionEditor.appendChild(addBtn);
  }

  function makeValueSelect(kind, value) {
    const opts = kind === "hover" ? HOVER_OPTIONS
              : kind === "click" ? CLICK_OPTIONS
              : ENTER_OPTIONS;
    return makeSelect(opts, value);
  }
  function makeSelect(options, value) {
    const sel = document.createElement("select");
    options.forEach((o) => {
      const opt = document.createElement("option");
      opt.value = o.v; opt.textContent = o.l;
      if (o.v === value) opt.selected = true;
      sel.appendChild(opt);
    });
    return sel;
  }

  /* ---------- apply interactions ---------- */
  function applyInteractions(root, list, isEditor) {
    /* clear prior tagging */
    root.querySelectorAll("[data-hover],[data-click]").forEach((n) => {
      n.removeAttribute("data-hover");
      n.removeAttribute("data-click");
      n.removeAttribute("data-link");
    });
    root.querySelectorAll(".reveal-target").forEach((n) => n.classList.remove("reveal-target"));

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
          /* mark next sibling as reveal target */
          const next = target.nextElementSibling;
          if (next) next.classList.add("reveal-target");
        }
        bindClick(target, ix, isEditor);
      }
    });
  }

  function bindClick(el, ix, isEditor) {
    if (el.__clickBound) el.removeEventListener("click", el.__clickBound);
    const handler = (e) => {
      if (isEditor && !e.altKey) {
        /* in editor we don't want every click to fire — require alt-click */
        return;
      }
      if (ix.value === "link" && ix.url) {
        window.open(ix.url, "_blank", "noopener");
        return;
      }
      if (ix.value === "reveal") {
        el.classList.toggle("is-revealed");
        return;
      }
      el.classList.remove("x-clicked-" + ix.value);
      void el.offsetWidth; /* restart animation */
      el.classList.add("x-clicked-" + ix.value);
    };
    el.__clickBound = handler;
    el.addEventListener("click", handler);
  }

  /* ---------- actions ---------- */
  function switchLayout(id) {
    currentPage().layout = id;
    /* keep compatible fields, drop interactions targeting elements that no longer exist (handled on next render) */
    rerenderAll();
    saveState();
  }

  function handlePageAction(i, act) {
    const page = state.pages[i];
    if (act === "del") {
      if (state.pages.length === 1) {
        alert("최소 한 페이지는 있어야 합니다.");
        return;
      }
      state.pages.splice(i, 1);
      if (state.currentIndex >= state.pages.length) state.currentIndex = state.pages.length - 1;
    } else if (act === "dup") {
      const copy = JSON.parse(JSON.stringify(page));
      copy.id = "p_" + Math.random().toString(36).slice(2, 9);
      state.pages.splice(i + 1, 0, copy);
      state.currentIndex = i + 1;
    } else if (act === "up" && i > 0) {
      [state.pages[i - 1], state.pages[i]] = [state.pages[i], state.pages[i - 1]];
      state.currentIndex = i - 1;
    } else if (act === "down" && i < state.pages.length - 1) {
      [state.pages[i + 1], state.pages[i]] = [state.pages[i], state.pages[i + 1]];
      state.currentIndex = i + 1;
    }
    rerenderAll();
    saveState();
  }

  function rerenderAll() {
    renderTemplatePicker();
    renderStage();
    renderContentEditor();
    renderInteractionEditor();
    renderPageList();
  }

  /* ---------- publish ---------- */
  function encodeState(s) {
    /* compress → base64url */
    const json = JSON.stringify({ pages: s.pages });
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function publish() {
    const data = encodeState(state);
    const url = new URL("viewer.html", location.href);
    url.hash = "d=" + data;
    const dlg = $("#publish-dialog");
    const ta = $("#publish-url");
    ta.value = url.toString();
    if (typeof dlg.showModal === "function") dlg.showModal();
    else window.open(url.toString(), "_blank");
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify({ pages: state.pages }, null, 2)],
      { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "presentation.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(reader.result);
        if (!obj.pages || !obj.pages.length) throw new Error("invalid");
        state.pages = obj.pages;
        state.currentIndex = 0;
        rerenderAll();
        saveState();
      } catch (e) {
        alert("JSON 파일을 읽을 수 없습니다.");
      }
    };
    reader.readAsText(file);
  }

  /* ---------- bindings ---------- */
  $("#btn-add-page").addEventListener("click", () => {
    state.pages.splice(state.currentIndex + 1, 0, makePage("bullets",
      { title: "새 페이지", items: "포인트 1\n포인트 2" }));
    state.currentIndex += 1;
    rerenderAll(); saveState();
  });

  $("#btn-prev").addEventListener("click", () => {
    if (state.currentIndex > 0) { state.currentIndex--; rerenderAll(); saveState(); }
  });
  $("#btn-next").addEventListener("click", () => {
    if (state.currentIndex < state.pages.length - 1) { state.currentIndex++; rerenderAll(); saveState(); }
  });

  $("#btn-publish").addEventListener("click", publish);
  $("#btn-preview").addEventListener("click", () => {
    const data = encodeState(state);
    const url = new URL("viewer.html", location.href);
    url.hash = "d=" + data;
    window.open(url.toString(), "_blank");
  });
  $("#btn-export").addEventListener("click", exportJson);
  $("#file-import").addEventListener("change", (e) => {
    if (e.target.files[0]) importJson(e.target.files[0]);
    e.target.value = "";
  });

  $("#btn-copy-url").addEventListener("click", async () => {
    const ta = $("#publish-url");
    try {
      await navigator.clipboard.writeText(ta.value);
      const b = $("#btn-copy-url");
      const old = b.textContent;
      b.textContent = "복사됨!";
      setTimeout(() => (b.textContent = old), 1200);
    } catch (_) {
      ta.select(); document.execCommand("copy");
    }
  });
  $("#btn-open-url").addEventListener("click", () => {
    window.open($("#publish-url").value, "_blank");
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea, select")) return;
    if (e.key === "ArrowLeft") $("#btn-prev").click();
    if (e.key === "ArrowRight") $("#btn-next").click();
  });

  rerenderAll();
})();
