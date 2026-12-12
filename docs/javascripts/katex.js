// Renders $...$ and $$...$$ math on every page (works with MkDocs Material + arithmatex generic mode)
function renderMath() {
  if (typeof renderMathInElement === "undefined") return;
  renderMathInElement(document.body, {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "$", right: "$", display: false },
      { left: "\\(", right: "\\)", display: false },
      { left: "\\[", right: "\\]", display: true }
    ],
    throwOnError: false
  });
}
if (typeof document$ !== "undefined") {
  document$.subscribe(renderMath);
} else {
  window.addEventListener("load", renderMath);
}
