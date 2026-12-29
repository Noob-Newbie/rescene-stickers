const byId = (id) => document.getElementById(id);

const imageBase = "https://arqachylpmku8348141.edge.naverncp.com/app/Event/2026/12/rescene_ddibu/pop/";
const template = byId("sticker-template");
const grid = document.querySelector(".grid");
const formatNumber = (n) => String(n).padStart(3, "0");

function createCard({ title }, i) {
  const label = formatNumber(i + 1);
  const card = template.content.firstElementChild.cloneNode(true);
  const link = card.querySelector(".sticker");
  const image = link.querySelector("img");
  const caption = link.querySelector(".sticker-caption");

  card.dataset.number = label;
  link.id = "s" + label;
  link.href = imageBase + "sticker_" + label + ".jpg";
  link.setAttribute("aria-label", label + "번 " + title + " 스티커 확대");
  image.src = link.href;
  image.alt = "리센느 띠부씰 " + label + "번";
  caption.title = label + " " + title;
  caption.querySelector("strong").textContent = label;
  caption.append(" " + title);
  return card;
}

const cards = stickerData.map(createCard);
grid.append(...cards);
const stickers = cards.map((card) => card.querySelector(".sticker"));
const buttons = cards.map((card) => card.querySelector(".own-toggle"));
const filterButtons = [...document.querySelectorAll("[data-filter]")];

// 상품별 스티커 번호는 양 끝을 모두 포함한다.
const categories = [
  { name: "전체", first: 1, last: cards.length },
  { name: "호빵 3종", first: 1, last: 30 },
  { name: "삼각김밥 6종", first: 31, last: 110 },
  { name: "스낵 5종", first: 111, last: 190 },
];
let category = categories[0];

function inCategory(n) {
  return n >= category.first && n <= category.last;
}

const categoryButtons = categories.map((item) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = item.name;
  const range = document.createElement("small");
  range.textContent = `${item.first}~${item.last}번 (${item.last - item.first + 1}종)`;
  button.append(range);
  button.onclick = () => {
    category = item;
    paintCollection();
    window.scrollTo(0, 0);
  };
  return button;
});
document.querySelector(".category-tabs").append(...categoryButtons);

const memberFilters = ["전체", "원이", "리브", "미나미", "메이", "제나", "유닛·단체"];
if (stickerData.some(needsReview)) memberFilters.push("확인 필요");
let member = "전체";

function needsReview({ members, incomplete }) {
  return !members.length || incomplete === true;
}

function matchesMember(item) {
  const { members } = item;
  if (member === "전체") return true;
  if (member === "유닛·단체") return members.length > 1;
  if (member === "확인 필요") return needsReview(item);
  return members.includes(member);
}

const memberButtons = memberFilters.map((name) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = name;
  button.onclick = () => {
    member = name;
    paintCollection();
    window.scrollTo(0, 0);
  };
  return button;
});
document.querySelector(".member-tabs").append(...memberButtons);

// 사진 목록 확대 및 축소
const defaultColumns = 10;
const zoomIn = byId("zoom-in");
const zoomOut = byId("zoom-out");
const zoomReset = byId("zoom-reset");
let columns = defaultColumns;
let pinch = null;

function cardAt(x, y) {
  return document.elementFromPoint(x, y)?.closest(".sticker-card");
}

function setColumns(value, anchor) {
  const next = Math.max(1, Math.min(defaultColumns, Math.round(value)));
  if (next === columns) return;

  // 행이 바뀌어도 기준 카드의 세로 위치를 유지한다.
  const top = anchor?.getBoundingClientRect().top;
  columns = next;
  grid.style.setProperty("--columns", columns);
  zoomReset.textContent = columns + "열";
  zoomIn.disabled = columns === 1;
  zoomOut.disabled = columns === defaultColumns;
  if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - top);
}

function firstVisibleCard() {
  const headerBottom = document.querySelector("header").getBoundingClientRect().bottom;
  return cards.find((card) => !card.hidden && card.getBoundingClientRect().bottom > headerBottom);
}

zoomIn.onclick = () => setColumns(columns - 1, firstVisibleCard());
zoomOut.onclick = () => setColumns(columns + 1, firstVisibleCard());
zoomReset.onclick = () => setColumns(defaultColumns, firstVisibleCard());

function distance(a, b) {
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}

grid.addEventListener(
  "touchstart",
  (event) => {
    pinch = null;
    if (event.touches.length !== 2) return;
    const [a, b] = event.touches;
    if (!grid.contains(a.target) || !grid.contains(b.target)) return;
    if (event.cancelable) event.preventDefault();
    const center = cardAt((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
    pinch = {
      anchor: center ?? a.target.closest(".sticker-card"),
      distance: distance(a, b),
      columns,
    };
  },
  { passive: false },
);

grid.addEventListener(
  "touchmove",
  (event) => {
    if (!pinch || event.touches.length !== 2) return;
    if (event.cancelable) event.preventDefault();
    const [a, b] = event.touches;
    setColumns((pinch.columns * pinch.distance) / Math.max(1, distance(a, b)), pinch.anchor);
  },
  { passive: false },
);

grid.addEventListener("touchend", () => {
  pinch = null;
});
grid.addEventListener("touchcancel", () => {
  pinch = null;
});

// 트랙패드 핀치와 Ctrl + 휠은 목록 위에서만 처리한다.
let wheelDelta = 0;
let lastWheelTime = 0;
grid.addEventListener(
  "wheel",
  (event) => {
    if (!event.ctrlKey || !event.cancelable) return;
    event.preventDefault();
    if (event.timeStamp - lastWheelTime > 200) wheelDelta = 0;
    lastWheelTime = event.timeStamp;
    wheelDelta += event.deltaMode === 0 ? event.deltaY : event.deltaY * 40;
    if (Math.abs(wheelDelta) < 30) return;
    setColumns(
      columns + Math.sign(wheelDelta),
      event.target.closest(".sticker-card") ?? firstVisibleCard(),
    );
    wheelDelta = 0;
  },
  { passive: false },
);

// 확대 보기와 번호 이동

const viewer = byId("viewer"),
  large = byId("large"),
  number = byId("number");
let index = 0,
  start = null;
function display(i) {
  index = i;
  const source = stickers[index].querySelector("img");
  large.src = source.src;
  large.alt = source.alt;
  byId("current").textContent = formatNumber(index + 1);
  paintModal();
}
// 확대 중 보유 상태를 변경해도 열었을 때의 목록 순서를 유지한다.
let viewerItems = [];
function moveViewer(step) {
  const position = viewerItems.indexOf(index);
  const length = viewerItems.length;
  if (length) display(viewerItems[(position + step + length) % length]);
}
function selectSticker(i, reveal = false) {
  document.querySelector(".chosen")?.classList.remove("chosen");
  const target = stickers[i];
  if (cards[i].hidden) {
    if (reveal) {
      if (!inCategory(i + 1)) category = categories[0];
      if (!matchesMember(stickerData[i])) member = "전체";
      setFilter("all");
    }
    else {
      focusActiveFilter();
      return;
    }
  }
  target.classList.add("chosen");
  target.focus({ preventScroll: true });
  if (
    target.getBoundingClientRect().top < document.querySelector("header").offsetHeight + 5 ||
    target.getBoundingClientRect().bottom > innerHeight - 5
  )
    target.scrollIntoView({ block: "center" });
}
stickers.forEach((a, i) =>
  a.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !viewer.showModal) return;
    e.preventDefault();
    viewerItems = cards.flatMap((card, n) => card.hidden ? [] : [n]);
    display(i);
    viewer.showModal();
  }),
);
byId("prev").onclick = () => moveViewer(-1);
byId("next").onclick = () => moveViewer(1);
byId("close").onclick = () => viewer.close();
viewer.addEventListener("click", (e) => {
  if (e.target === viewer) viewer.close();
});
viewer.addEventListener("close", () => {
  large.removeAttribute("src");
  selectSticker(index);
});
viewer.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    moveViewer(e.key === "ArrowLeft" ? -1 : 1);
  }
});
large.addEventListener(
  "touchstart",
  (e) => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  },
  { passive: true },
);
large.addEventListener(
  "touchend",
  (e) => {
    if (!start) return;
    const x = e.changedTouches[0].clientX - start.clientX,
      y = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.4) moveViewer(x < 0 ? 1 : -1);
    start = null;
  },
  { passive: true },
);
number.oninvalid = () => number.setCustomValidity("1부터 190까지의 번호를 입력해 주세요.");
number.oninput = () => number.setCustomValidity("");
byId("jump").onsubmit = (e) => {
  e.preventDefault();
  const i = Number(number.value) - 1;
  if (!stickers[i]) return;
  number.value = "";
  selectSticker(i, true);
};

// 수집 기록 저장 및 복원
const STORE_KEY = "rescene.stickerbook.collection.v1";
const collectionStatus = byId("collection-status");
let owned = new Set(),
  filter = "all",
  statusTimer;
function parseRecord(value) {
  if (value === null) return new Set();
  const record = typeof value === "string" ? JSON.parse(value) : value;
  if (
    !record ||
    record.version !== 1 ||
    !Array.isArray(record.owned) ||
    record.owned.length > stickers.length ||
    record.owned.some((n) => !Number.isInteger(n) || n < 1 || n > stickers.length)
  )
    throw new Error("지원하지 않는 기록 형식입니다.");
  return new Set(record.owned);
}
function recordJSON() {
  return JSON.stringify({ version: 1, owned: [...owned].sort((a, b) => a - b) }, null, 2);
}
function showStatus(message, error = false) {
  clearTimeout(statusTimer);
  collectionStatus.textContent = message;
  collectionStatus.dataset.error = String(error);
  collectionStatus.hidden = false;
  if (!error)
    statusTimer = setTimeout(() => {
      collectionStatus.hidden = true;
    }, 4500);
}
function loadRecord() {
  try {
    owned = parseRecord(localStorage.getItem(STORE_KEY));
  } catch (error) {
    showStatus("브라우저에 저장된 기록을 읽을 수 없습니다. 내보내기로 기록을 백업해 주세요.", true);
  }
}
function saveRecord() {
  try {
    localStorage.setItem(STORE_KEY, recordJSON());

    return true;
  } catch (error) {
    showStatus("브라우저 저장이 차단되었습니다. 기록을 내보내기로 백업해 주세요.", true);
    return false;
  }
}

// 보유 상태와 필터 표시
function paintModal() {
  if (!stickers[index]) return;
  const has = owned.has(index + 1);
  const button = byId("modal-own");
  button.setAttribute("aria-pressed", String(has));
  button.textContent = has ? "✓ 보유 중 · 체크 해제" : "보유 등록";
  byId("modal-caption-text").textContent = stickers[index].querySelector(".sticker-caption").textContent;
}
function paintCollection() {
  const included = stickerData.map((item, i) => inCategory(i + 1) && matchesMember(item));
  const total = included.filter(Boolean).length;
  const count = [...owned].filter((n) => included[n - 1]).length;
  const pct = total ? Math.round((count / total) * 1000) / 10 : 0;
  memberButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.textContent === member));
  });
  categoryButtons.forEach((button, i) => {
    button.setAttribute("aria-pressed", String(categories[i] === category));
  });
  byId("category-total").textContent = total;
  byId("collection-progress").max = total || 1;
  byId("owned-count").textContent = count;
  byId("missing-count").textContent = total - count;
  byId("owned-percent").textContent = pct + "%";
  byId("collection-progress").value = count;
  let visible = 0;
  cards.forEach((card, i) => {
    const has = owned.has(i + 1),
      button = buttons[i],
      label = formatNumber(i + 1);
    card.classList.toggle("is-owned", has);
    button.setAttribute("aria-pressed", String(has));
    button.setAttribute("aria-label", label + "번 " + (has ? "보유 해제" : "보유 등록"));
    button.title = has ? "보유 해제" : "보유 등록";
    card.hidden = !included[i] || (filter === "owned" && !has) || (filter === "missing" && has);
    if (!card.hidden) visible++;
  });
  filterButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
  const empty = byId("empty-state");
  empty.hidden = visible !== 0;
  empty.textContent = !total
    ? "이 상품에 해당하는 스티커가 없어요."
    : filter === "owned"
      ? "아직 보유한 스티커가 없어요. 체크 버튼을 눌러 등록해 보세요."
      : "모든 스티커를 모았어요!";
  paintModal();
}
function focusActiveFilter() {
  filterButtons.find((b) => b.dataset.filter === filter)?.focus({ preventScroll: true });
}
function setFilter(next) {
  if (!["all", "owned", "missing"].includes(next)) return;
  filter = next;
  paintCollection();
}
function toggleOwned(i) {
  const n = i + 1;
  if (owned.has(n)) owned.delete(n);
  else owned.add(n);
  saveRecord();
  paintCollection();
  if (cards[i].hidden && !viewer.open) focusActiveFilter();
}
buttons.forEach((button, i) => button.addEventListener("click", () => toggleOwned(i)));
filterButtons.forEach((button) =>
  button.addEventListener("click", () => setFilter(button.dataset.filter)),
);
byId("modal-own").addEventListener("click", () => toggleOwned(index));
const colorToggle = byId("color-toggle");
document.body.classList.add("dim-unowned");
colorToggle.addEventListener("click", () => {
  const active = document.body.classList.toggle("dim-unowned");
  colorToggle.setAttribute("aria-pressed", String(active));
});

// JSON 백업과 탭 간 동기화
byId("export-record").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([recordJSON()], { type: "application/json;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "rescene_collection.json";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showStatus("수집 기록 " + owned.size + "장 내보내기를 시작했습니다.");
});
byId("import-record").addEventListener("click", () => byId("import-file").click());
byId("import-file").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > 100000) throw new Error("파일이 너무 큽니다.");
    const next = parseRecord(await file.text());
    const differs = next.size !== owned.size || [...next].some((n) => !owned.has(n));
    if (
      owned.size > 0 &&
      differs &&
      !window.confirm("현재 기록 " + owned.size + "장을 가져온 기록 " + next.size + "장으로 교체할까요?")
    )
      return;
    owned = next;
    const saved = saveRecord();
    setFilter("all");
    if (saved) showStatus("수집 기록 " + owned.size + "장을 가져왔습니다.");
  } catch (error) {
    showStatus("가져오기에 실패했습니다. 올바른 스티커북 JSON 기록인지 확인해 주세요.", true);
  }
});
window.addEventListener("storage", (e) => {
  if (e.key !== STORE_KEY && e.key !== null) return;
  try {
    owned = parseRecord(e.key === null ? null : e.newValue);
    paintCollection();
  } catch (error) {
    showStatus("다른 탭에서 변경된 기록을 읽을 수 없습니다.", true);
  }
});
loadRecord();
paintCollection();
