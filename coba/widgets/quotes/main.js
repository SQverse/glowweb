const box = $("widget");
let daily = null, current = null;

async function show(quote) {
  if (current) {
    box.classList.add("fading");
    await new Promise(done => setTimeout(done, 350));
  }
  current = quote;
  $("text").textContent = quote.text;
  $("source").textContent = quote.source;
  box.dataset.size = quote.text.length <= 45 ? "short" : quote.text.length <= 85 ? "medium" : "long";
  box.classList.remove("fading");
}

startWidget({
  render() {
    if (data.quote.text === daily) return;  // quote pilihan sendiri bertahan sampai ganti hari
    daily = data.quote.text;
    show(data.quote);
  },
  async click() {
    show(await window.pywebview.api.next_quote(current?.text ?? ""));
  },
});
