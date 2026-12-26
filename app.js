"use strict";

const SLIDES = "application/vnd.google-apps.presentation";
const DESCRIPTIONS = {
  "양자중첩": "큐비트의 중첩, 이중 슬릿 실험, 슈뢰딩거의 고양이, 측정과 결어긋남",
  "양자컴퓨터": "원리, 하드웨어 방식, 알고리즘, 2025~2026년 성과와 남은 과제",
};

const data = window.DRIVE_DATA || { folderId: "", syncedAt: "", files: [] };
const $ = (id) => document.getElementById(id);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function kind(file) {
  if (file.mimeType === SLIDES) return ["슬라이드", "slides"];
  if (file.mimeType === "application/vnd.google-apps.document") return ["문서", "doc"];
  if (file.mimeType === "application/vnd.google-apps.spreadsheet") return ["시트", "sheet"];
  if (file.name.endsWith(".md")) return ["마크다운", "md"];
  return ["파일", "etc"];
}

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short" }) : "-";

function showSlide(file, tab) {
  $("viewer").src = `https://docs.google.com/presentation/d/${encodeURIComponent(file.id)}/embed?start=false&loop=false`;
  $("viewerDesc").textContent = DESCRIPTIONS[file.name] || file.name;
  $("viewerOpen").href = file.webViewLink;
  for (const button of $("tabs").children) {
    button.setAttribute("aria-selected", String(button === tab));
  }
}

function renderSlides() {
  const slides = data.files
    .filter((f) => f.mimeType === SLIDES)
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));
  $("tabs").replaceChildren();
  if (!slides.length) return;
  $("viewerSection").hidden = false;
  for (const file of slides) {
    const tab = el("button", "tab", file.name);
    tab.type = "button";
    tab.setAttribute("role", "tab");
    tab.addEventListener("click", () => showSlide(file, tab));
    $("tabs").append(tab);
  }
  showSlide(slides[0], $("tabs").firstChild);
}

function renderFiles(keyword = "") {
  const word = keyword.trim().toLowerCase();
  const list = data.files.filter((f) => f.name.toLowerCase().includes(word));
  $("files").replaceChildren(...list.map((file) => {
    const [label, type] = kind(file);
    const card = el("a", "card");
    card.href = file.webViewLink;
    card.target = "_blank";
    card.rel = "noopener";

    const top = el("div", "card-top");
    top.append(el("span", `badge ${type}`, label),
      el("span", "access", file.public ? "링크 공개" : "비공개"));
    card.append(top, el("h3", "", file.name), el("p", "", formatDate(file.modifiedTime)));
    return card;
  }));
  $("empty").hidden = list.length > 0;
}

$("folderLink").href = `https://drive.google.com/drive/folders/${encodeURIComponent(data.folderId)}`;
$("search").addEventListener("input", (event) => renderFiles(event.target.value));
$("live").addEventListener("toggle", () => {
  if ($("live").open && !$("liveFrame").src) {
    $("liveFrame").src = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(data.folderId)}#grid`;
  }
});

function renderAll() {
  $("synced").textContent = `파일 ${data.files.length}개 · 동기화 ${formatDate(data.syncedAt)}`;
  renderSlides();
  renderFiles($("search").value);
}

renderAll();
