const CLOSED = 56, MENU = 144, ROW = 36;  // tinggi widget dalam pixel CSS
const query = $("query"), results = $("results");
const api = () => window.pywebview.api;
let opened = false, items = [], selected = 0, asked = 0;

const resize = height => api().resize(Math.round(height * devicePixelRatio));

async function open() {
  opened = true;
  document.body.classList.add("open");
  await api().focus();
  query.focus();
}

function close() {
  if (!opened) return;
  opened = false;
  document.body.classList.remove("open");
  query.value = "";
  query.blur();
  show([]);
}

function select(index) {
  selected = index;
  [...results.children].forEach((row, i) => row.setAttribute("aria-selected", i === index));
  query.setAttribute("aria-activedescendant", items.length ? `result-${index}` : "");
}

function show(next) {
  items = next;
  results.hidden = !items.length;
  query.setAttribute("aria-expanded", String(Boolean(items.length)));
  results.replaceChildren(...items.map((item, i) => {
    const row = document.createElement("li");
    row.id = `result-${i}`;
    row.setAttribute("role", "option");
    for (const text of [item.name, item.kind]) row.append(Object.assign(document.createElement("span"), { textContent: text }));
    if (item.pin) row.append(item.pin);
    row.addEventListener("pointermove", () => { if (selected !== i) select(i); });
    row.addEventListener("click", () => run(i));
    return row;
  }));
  select(0);
  resize(items.length ? CLOSED + items.length * ROW + 20 : CLOSED);
}

// Tombol sematkan di baris aplikasi; Ctrl+Enter melakukan hal yang sama untuk baris terpilih
function pinButton(app) {
  const button = document.createElement("button");
  button.className = "pin";
  const paint = pinned => {
    button.classList.toggle("on", pinned);
    button.title = pinned ? T("Lepas dari dock (Ctrl+Enter)", "Unpin from dock (Ctrl+Enter)") : T("Sematkan ke dock (Ctrl+Enter)", "Pin to dock (Ctrl+Enter)");
    button.setAttribute("aria-label", pinned ? T(`Lepas ${app.name} dari dock`, `Unpin ${app.name} from dock`) : T(`Sematkan ${app.name} ke dock`, `Pin ${app.name} to dock`));
  };
  paint(app.pinned);
  button.innerHTML = '<svg viewBox="0 0 16 16"><path d="M6 2.500h4M7 2.500v4L4.500 9h7L9 6.500v-4M8 9v4.500"/></svg>';
  button.addEventListener("click", async event => {
    event.stopPropagation();
    paint(await api().pin_app(app.id));
    query.focus();
  });
  return button;
}

async function search() {
  const text = query.value.trim(), turn = ++asked;
  const apps = text ? await api().search_apps(text) : [];
  if (turn !== asked || !opened) return;  // sudah ada ketikan yang lebih baru
  show(text ? [
    ...apps.map(app => ({ name: app.name, kind: T("Aplikasi", "App"), run: () => api().open_app(app.id), pin: pinButton(app) })),
    { name: text, kind: T("Cari di Google", "Search Google"), run: () => api().search_web(text) },
    { name: text, kind: T("Cari file di laptop", "Search files"), run: () => api().search_files(text) },
  ] : []);
}

function run(index) {
  items[index]?.run();
  close();
}

query.addEventListener("input", search);
query.addEventListener("keydown", event => {
  if (event.key === "Enter" && event.ctrlKey) items[selected]?.pin?.click();
  else if (event.key === "Enter") run(selected);
  else if (event.key === "Escape") close();
  else if (event.key === "ArrowDown" && items.length) select((selected + 1) % items.length);
  else if (event.key === "ArrowUp" && items.length) select((selected + items.length - 1) % items.length);
  else return;
  event.preventDefault();
});
addEventListener("blur", close);

startWidget({
  render() {},
  click: open,
  busy: () => opened,
  menuChanged(visible) {
    if (visible) close();
    resize(visible ? MENU : CLOSED);
  },
});
