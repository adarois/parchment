"use strict";
/* puts the words, pictures and colours chosen in the workshop (changes.js) onto the page */
const Site = (() => {
  const tidy = t => t.replace(/\s+/g, " ").trim(), blank = () => ({ words: {}, links: {}, pictures: {}, colours: {} });
  let now = blank(), seen = new WeakMap(), watching = false, paint;
  // never touched: anything a person made themself
  const THEIRS = ".piece,#page,#found,#shelf,#picks,#jobs,#nets,#tpls,#words,#caption,textarea,script,style,[contenteditable],[data-raw]";
  const word = t => { const w = now.words[tidy(t || "")]; return w == null ? t : w; };
  const pic = path => now.pictures[path] || path;
  function dress(n) {
    const v = n.nodeValue; if (!v.trim() || n.parentElement?.closest(THEIRS)) return;
    const s = seen.get(n), from = s && s.now === v ? s.was : v, k = tidy(from), w = now.words[k];
    const to = w == null ? from : from.match(/^\s*/)[0] + w + from.match(/\s*$/)[0];
    seen.set(n, { was: from, now: to }); if (to !== v) n.nodeValue = to;
  }
  const texts = root => { if (root.nodeType === 3) return [root]; if (root.nodeType !== 1) return []; const t = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), o = []; while (t.nextNode()) o.push(t.currentNode); return o; };
  function props(root) {
    if (root.nodeType !== 1) return;
    const each = (q, fn) => { if (root.matches(q)) fn(root); root.querySelectorAll(q).forEach(fn); };
    each("input[placeholder]", i => { i.dataset.was ??= i.placeholder; i.placeholder = word(i.dataset.was); });
    each("a[href]", a => { if (a.closest(THEIRS)) return; a.dataset.href ??= a.getAttribute("href"); const to = now.links[a.dataset.href]; if (to || a.getAttribute("href") !== a.dataset.href) a.setAttribute("href", to || a.dataset.href); });
    each("img,image", i => {
      if (i.closest(".piece")) return; const at = i.localName === "img" ? "src" : "href";
      if (!i.dataset.pic) { const p = i.getAttribute(at) || ""; if (!p.startsWith("pictures/")) return; i.dataset.pic = p; if (at === "href") i.dataset.shape = JSON.stringify(["x", "y", "width", "height", "clip-path"].map(k => [k, i.getAttribute(k)])); }
      const p = pic(i.dataset.pic); if (i.getAttribute(at) === p) return; i.setAttribute(at, p);
      if (at !== "href") return;                             // the cut-out figures: a new picture fills the same frame, uncut
      for (const [k, v] of JSON.parse(i.dataset.shape)) v == null ? i.removeAttribute(k) : i.setAttribute(k, v);
      if (p !== i.dataset.pic) { const b = i.ownerSVGElement.viewBox.baseVal; i.removeAttribute("clip-path"); i.setAttribute("x", b.x); i.setAttribute("y", b.y); i.setAttribute("width", b.width); i.setAttribute("height", b.height); i.setAttribute("preserveAspectRatio", "xMidYMax meet"); }
    });
  }
  const PAINT = { red: "--red", rose: "--rose", mist: "--mist", night: "--night", forest: "--forest", sea: "--sea", cream: "--cream", coal: "--coal", olive: "--olive" };
  function apply(c) {
    if (c) now = { ...blank(), ...c };
    const rules = Object.entries(PAINT).filter(([k]) => /^#[0-9a-f]{6}$/i.test(now.colours[k] || "")).map(([k, v]) => `${v}:${now.colours[k]}`);
    for (const [v, p] of [["--pic-star", "pictures/star.png"], ["--pic-rose", "pictures/plant-rose.webp"], ["--pic-snail", "pictures/sea-snail.webp"]]) if (now.pictures[p]) rules.push(`${v}:url("${now.pictures[p].replace(/["\\\n]/g, "")}")`);
    (paint ||= document.head.appendChild(document.createElement("style"))).textContent = `:root{${rules.join(";")}}`;
    texts(document.body).forEach(dress); props(document.body);
    if (!watching) {
      watching = true;
      new MutationObserver(ms => { for (const m of ms) { if (m.type === "characterData") dress(m.target); else m.addedNodes.forEach(n => { texts(n).forEach(dress); props(n); }); } }).observe(document.body, { childList: true, characterData: true, subtree: true });
    }
  }
  return { apply, blank, word, pic, tidy, texts, THEIRS, was: n => seen.get(n)?.was ?? n.nodeValue, get content() { return now; } };
})();
