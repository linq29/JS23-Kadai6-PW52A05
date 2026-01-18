function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function loadProverb() {
  const res = await fetch("/api/proverb/random");
  const data = await res.json();
  const p = data.proverb;

  document.getElementById("proverbKanji").textContent = p?.proverb || "—";
  document.getElementById("proverbId").textContent = p?.proverbID ? `#${p.proverbID}` : "";

  // ruby を効かせるため innerHTML
  document.getElementById("proverbHiragana").innerHTML = p?.hiragana || escapeHtml(p?.proverb || "—");
  document.getElementById("proverbDesc").textContent = p?.proverbDesc || "";
}

async function fetchVisits(query = "") {
  const res = await fetch("/api/visit/list" + query);
  const data = await res.json();
  return data.visits || [];
}

function renderVisitCards(visits, targetId, emptyMessage) {
  const root = document.getElementById(targetId);

  if (!visits.length) {
    root.innerHTML = `<p>${emptyMessage}</p>`;
    return;
  }

  root.innerHTML = visits.map(v => `
    <div class="card">
      <div class="row">
        <strong>${escapeHtml(v.shrine)}</strong>
        <span>${escapeHtml(v.visitDate || "")}</span>
      </div>
      <div>所在地：${escapeHtml(v.prefecture)}</div>
      <div>ご利益：${(v.blessings || []).map(escapeHtml).join("、") || "—"}</div>
      <div>御朱印：${v.goshuin ? "あり" : "なし"}${v.goshuin && (v.goshuinTypes||[]).length ? `（${(v.goshuinTypes||[]).map(escapeHtml).join("、")}）` : ""}</div>
      ${v.memo ? `<div class="memo">${escapeHtml(v.memo)}</div>` : ""}
      <div class="actions">
        <a class="btn-sub" href="/edit?edit=${v.id}">編集</a>
        <button class="btn-danger" data-del="${v.id}" type="button">削除</button>
      </div>
    </div>
  `).join("");

  root.querySelectorAll("[data-del]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.del;
      await fetch(`/api/visit/delete/${id}`, { method: "POST" });

      // 削除後は一覧・検索結果を両方更新
      await loadMainList();
      await runSearchFromInput();
    });
  });
}

async function loadMainList() {
  const visits = await fetchVisits("");
  renderVisitCards(visits, "list", "まだ記録がありません。");
}

async function runSearch(keyword) {
  const q = keyword ? `?keyword=${encodeURIComponent(keyword)}` : "";
  const visits = keyword ? await fetchVisits(q) : [];
  renderVisitCards(visits, "searchResult", keyword ? "該当する記録がありません。" : "検索キーワードを入力してください。");
}

async function runSearchFromInput() {
  const input = document.getElementById("keyword");
  const kw = (input?.value || "").trim();
  await runSearch(kw);
}

document.getElementById("reloadProverbBtn").addEventListener("click", loadProverb);

document.getElementById("searchForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  await runSearchFromInput();
});

document.getElementById("clearSearchBtn").addEventListener("click", async () => {
  document.getElementById("keyword").value = "";
  await runSearch("");
});

loadProverb();
loadMainList();
runSearch(""); // 初期表示
