// Tugas dan catatan; disimpan glowdesk.py ke catatan.json.
const CHECK = '<svg viewBox="0 0 12 12"><path d="m2.500 6.200 2.300 2.300L9.500 3.700"/></svg>';
const X = '<svg viewBox="0 0 16 16"><path d="m4 4 8 8m0-8-8 8"/></svg>';
const api = () => window.pywebview.api;
let notes = { tasks: [], note: "", tab: "tugas" }, loaded = false, saveTimer = null;

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = null; api().notes_save(notes); }, 400);
}

// Widget desktop tidak menerima ketikan sampai diminta fokus
const typing = () => api().focus();

// ---------- tab

function showTab(tab) {
  notes.tab = tab;
  for (const button of document.querySelectorAll("[role=tab]")) {
    const chosen = button.dataset.tab === tab;
    button.setAttribute("aria-selected", chosen);
    button.tabIndex = chosen ? 0 : -1;
    $(button.dataset.tab).hidden = !chosen;
  }
}
for (const button of document.querySelectorAll("[role=tab]")) {
  button.addEventListener("click", () => { showTab(button.dataset.tab); save(); });
}

// ---------- tugas

const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function drawTasks(focusId) {
  // Yang belum selesai di atas, urutannya tetap seperti saat ditambahkan
  const ordered = [...notes.tasks.filter(t => !t.done), ...notes.tasks.filter(t => t.done)];
  $("tasks").replaceChildren(...ordered.map(task => {
    const row = make("li", task.done ? "done" : "");
    const check = make("button", "check", CHECK);
    check.setAttribute("aria-label", task.done ? T(`Tandai belum selesai: ${task.text}`, `Mark as not done: ${task.text}`) : T(`Tandai selesai: ${task.text}`, `Mark as done: ${task.text}`));
    check.setAttribute("aria-pressed", task.done);
    check.addEventListener("click", () => {
      task.done = !task.done;
      task.doneAt = task.done ? Date.now() : undefined;
      drawTasks();
      save();
    });

    const text = make("input", "text");
    Object.assign(text, { type: "text", value: task.text, spellcheck: false, autocomplete: "off" });
    text.setAttribute("aria-label", T("Ubah tugas", "Edit task"));
    text.addEventListener("focus", typing);
    text.addEventListener("input", () => { task.text = text.value; save(); });
    text.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === "Escape") text.blur();
      // Hapus tugas yang sudah kosong, seperti di aplikasi catatan pada umumnya
      if (event.key === "Backspace" && !text.value) { event.preventDefault(); remove(task); $("new").focus(); }
    });
    text.addEventListener("blur", () => { if (!task.text.trim()) remove(task); });

    const shut = make("button", "remove", X);
    shut.setAttribute("aria-label", T(`Hapus tugas: ${task.text}`, `Delete task: ${task.text}`));
    shut.addEventListener("click", () => remove(task));

    row.append(check, text, shut);
    if (task.id === focusId) requestAnimationFrame(() => text.focus());
    return row;
  }));
  const left = notes.tasks.filter(t => !t.done).length, done = notes.tasks.length - left;
  $("left").textContent = left ? left : "";
  $("count").textContent = notes.tasks.length ? `${done}/${notes.tasks.length}` : "0";
  $("widget").style.setProperty("--done", notes.tasks.length ? Math.round(done / notes.tasks.length * 100) : 0);
  $("clear").hidden = !done;
  $("clear").textContent = T(`Hapus yang selesai (${done})`, `Clear done (${done})`);
}

function make(tag, className, html) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (html) element.innerHTML = html;
  return element;
}

function remove(task) {
  notes.tasks = notes.tasks.filter(t => t !== task);
  drawTasks();
  save();
}

$("add").addEventListener("submit", event => {
  event.preventDefault();
  const text = $("new").value.trim();
  if (!text) return;
  notes.tasks.push({ id: makeId(), text, done: false });
  $("new").value = "";
  drawTasks();
  save();
  $("tasks").lastElementChild?.scrollIntoView({ block: "nearest" });
});
$("new").addEventListener("focus", typing);
$("new").addEventListener("keydown", event => { if (event.key === "Escape") $("new").blur(); });
$("clear").addEventListener("click", () => {
  notes.tasks = notes.tasks.filter(t => !t.done);
  drawTasks();
  save();
});

// ---------- catatan

$("note").addEventListener("focus", typing);
$("note").addEventListener("input", () => { notes.note = $("note").value; save(); });

// ---------- klik di isian tidak menggeser widget, dan klik kanan di sana tetap menu teks biasa

for (const id of ["tasks", "add", "clear", "note"]) {
  $(id).addEventListener("pointerdown", event => event.stopPropagation());
  $(id).addEventListener("contextmenu", event => event.stopPropagation());
}
for (const button of document.querySelectorAll("[role=tab]")) {
  button.addEventListener("pointerdown", event => event.stopPropagation());
}
// Simpan segera kalau widget ditinggalkan
addEventListener("blur", () => {
  if (saveTimer) { clearTimeout(saveTimer); api().notes_save(notes); saveTimer = null; }
});

startWidget({
  async render() {
    if (loaded) return;
    loaded = true;
    notes = { tasks: [], note: "", tab: "tugas", ...(await api().notes_load()) };
    $("note").value = notes.note;
    showTab(notes.tab);
    drawTasks();
  },
  restyle: () => drawTasks(),  // bahasanya bisa ikut berganti
});
showTab("tugas");
