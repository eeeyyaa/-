/* Slide layout templates
 * Each template:
 *   { label, fields: [{ key, label, type, placeholder }],
 *     render(data) -> HTMLElement }
 *
 * Rendered slide root must carry class "slide layout-<id>".
 * Elements that should be selectable as interaction targets
 * are marked with class "ix-target". `tagElements` then assigns
 * stable elids to them.
 */
(function () {
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const ix = (n) => { n.classList.add("ix-target"); return n; };

  function multiline(str) {
    return (str || "").split(/\r?\n/).filter((s) => s.length > 0);
  }

  const T = {};

  T.title = {
    label: "타이틀",
    fields: [
      { key: "title", label: "제목", type: "text", placeholder: "내 프레젠테이션" },
      { key: "subtitle", label: "부제", type: "text", placeholder: "부제를 입력하세요" },
    ],
    render(d) {
      const root = el("div", "slide layout-title");
      root.appendChild(ix(el("h1", null, d.title || "제목 없음")));
      if (d.subtitle) root.appendChild(ix(el("p", "subtitle", d.subtitle)));
      return root;
    },
  };

  T.section = {
    label: "섹션",
    fields: [
      { key: "title", label: "섹션 제목", type: "text", placeholder: "01. 시작하며" },
      { key: "subtitle", label: "설명", type: "text" },
    ],
    render(d) {
      const root = el("div", "slide layout-section");
      root.appendChild(ix(el("h1", null, d.title || "섹션")));
      if (d.subtitle) root.appendChild(ix(el("p", "subtitle", d.subtitle)));
      return root;
    },
  };

  T.bullets = {
    label: "불릿",
    fields: [
      { key: "title", label: "제목", type: "text", placeholder: "주요 포인트" },
      { key: "items", label: "항목 (한 줄에 하나)", type: "textarea",
        placeholder: "포인트 1\n포인트 2\n포인트 3" },
    ],
    render(d) {
      const root = el("div", "slide layout-bullets");
      if (d.title) root.appendChild(ix(el("h2", null, d.title)));
      const ul = el("ul");
      multiline(d.items).forEach((line) => {
        ul.appendChild(ix(el("li", null, line)));
      });
      if (!ul.children.length) ul.appendChild(el("li", "subtitle", "(항목 없음)"));
      root.appendChild(ul);
      return root;
    },
  };

  T.twoCol = {
    label: "2단 컬럼",
    fields: [
      { key: "leftTitle", label: "왼쪽 제목", type: "text" },
      { key: "leftBody", label: "왼쪽 내용", type: "textarea" },
      { key: "rightTitle", label: "오른쪽 제목", type: "text" },
      { key: "rightBody", label: "오른쪽 내용", type: "textarea" },
    ],
    render(d) {
      const root = el("div", "slide layout-two-col");
      const cols = el("div", "cols");
      const left = el("div", "col");
      if (d.leftTitle) left.appendChild(ix(el("h2", null, d.leftTitle)));
      if (d.leftBody)  left.appendChild(ix(el("p", null, d.leftBody)));
      const right = el("div", "col");
      if (d.rightTitle) right.appendChild(ix(el("h2", null, d.rightTitle)));
      if (d.rightBody)  right.appendChild(ix(el("p", null, d.rightBody)));
      cols.appendChild(left); cols.appendChild(right);
      root.appendChild(cols);
      return root;
    },
  };

  T.quote = {
    label: "인용문",
    fields: [
      { key: "quote", label: "인용", type: "textarea",
        placeholder: "디자인은 외관이 아니라 작동 방식이다." },
      { key: "author", label: "출처", type: "text", placeholder: "스티브 잡스" },
    ],
    render(d) {
      const root = el("div", "slide layout-quote");
      const inner = el("div");
      inner.appendChild(ix(el("div", "quote", d.quote || "인용문을 입력하세요")));
      if (d.author) inner.appendChild(ix(el("div", "author", "— " + d.author)));
      root.appendChild(inner);
      return root;
    },
  };

  T.imageText = {
    label: "이미지+텍스트",
    fields: [
      { key: "title", label: "제목", type: "text" },
      { key: "body",  label: "설명", type: "textarea" },
      { key: "image", label: "이미지 URL", type: "url",
        placeholder: "https://..." },
    ],
    render(d) {
      const root = el("div", "slide layout-image-text");
      if (d.title) root.appendChild(ix(el("h2", null, d.title)));
      const cols = el("div", "cols");
      const imgWrap = el("div", "img-wrap");
      if (d.image) {
        const img = el("img");
        img.src = d.image;
        img.alt = d.title || "";
        imgWrap.appendChild(ix(img));
      } else {
        imgWrap.appendChild(el("div", "img-placeholder", "이미지 URL을 입력하세요"));
      }
      const textCol = el("div", "col");
      if (d.body) textCol.appendChild(ix(el("p", null, d.body)));
      cols.appendChild(imgWrap); cols.appendChild(textCol);
      root.appendChild(cols);
      return root;
    },
  };

  T.hero = {
    label: "히어로",
    fields: [
      { key: "image", label: "배경 이미지 URL", type: "url" },
      { key: "title", label: "제목", type: "text" },
      { key: "subtitle", label: "설명", type: "text" },
    ],
    render(d) {
      const root = el("div", "slide layout-hero");
      if (d.image) root.style.backgroundImage = `url("${d.image.replace(/"/g, "%22")}")`;
      else root.style.background = "linear-gradient(135deg,#4f46e5,#9333ea)";
      root.appendChild(ix(el("h1", null, d.title || "히어로")));
      if (d.subtitle) root.appendChild(ix(el("p", "subtitle", d.subtitle)));
      return root;
    },
  };

  T.stats = {
    label: "통계",
    fields: [
      { key: "title", label: "제목", type: "text" },
      { key: "stats", label: "통계 (한 줄에 '값=라벨')", type: "textarea",
        placeholder: "98%=만족도\n10x=성장\n200K=사용자" },
    ],
    render(d) {
      const root = el("div", "slide layout-stats");
      if (d.title) root.appendChild(ix(el("h2", null, d.title)));
      const wrap = el("div", "stats");
      multiline(d.stats).slice(0, 6).forEach((line) => {
        const [num, ...rest] = line.split("=");
        const stat = el("div", "stat");
        stat.appendChild(el("div", "num", (num || "").trim()));
        stat.appendChild(el("div", "lbl", rest.join("=").trim()));
        wrap.appendChild(ix(stat));
      });
      root.appendChild(wrap);
      return root;
    },
  };

  T.code = {
    label: "코드",
    fields: [
      { key: "title", label: "제목", type: "text" },
      { key: "code",  label: "코드", type: "textarea",
        placeholder: "function hello() {\n  return 'world'\n}" },
    ],
    render(d) {
      const root = el("div", "slide layout-code");
      if (d.title) root.appendChild(ix(el("h2", null, d.title)));
      const code = el("pre", "code-wrap");
      code.textContent = d.code || "";
      root.appendChild(ix(code));
      return root;
    },
  };

  /* assign stable elids based on DOM order so they survive re-renders */
  function tagElements(slide) {
    const list = [];
    const targets = slide.querySelectorAll(".ix-target");
    targets.forEach((node, i) => {
      const elid = "e" + i;
      node.dataset.elid = elid;
      list.push({
        elid,
        tag: node.tagName.toLowerCase(),
        preview: (node.textContent || node.getAttribute("alt") || "").trim().slice(0, 24) || "(빈 요소)",
      });
    });
    return list;
  }

  window.SLIDE_TEMPLATES = T;
  window.SLIDE_TEMPLATES_ORDER = [
    "title", "section", "bullets", "twoCol", "quote",
    "imageText", "hero", "stats", "code",
  ];
  window.tagElements = tagElements;
})();
