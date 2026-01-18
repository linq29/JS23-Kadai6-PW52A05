function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function apiGet(url) {
  const res = await fetch(url);
  return { ok: res.ok, data: await res.json() };
}

async function apiPost(url, bodyParams) {
  const res = await fetch(url, {
    method: "POST",
    body: new URLSearchParams(bodyParams),
  });
  return { ok: res.ok, data: await res.json() };
}

function setEditMode(on) {
  document.getElementById("cancelEditBtn").style.display = on ? "inline-block" : "none";
  document.getElementById("submitBtn").textContent = on ? "更新" : "保存";
  document.getElementById("formTitle").textContent = on ? "記録を編集" : "今日はどの神社にお参りしました？";
}

function updateMemoCount() {
  const memoEl = document.getElementById("memo");
  const countEl = document.getElementById("memoCount");
  countEl.textContent = String(memoEl.value.length);
}

function updateGoshuinTypeVisibility() {
  const yes = document.querySelector('input[name="goshuin"][value="yes"]').checked;
  const wrap = document.getElementById("goshuinTypeWrap");
  wrap.style.display = yes ? "block" : "none";
  if (!yes) {
    wrap.querySelectorAll('input[name="goshuinTypes"]').forEach(cb => cb.checked = false);
  }
}

function clearFormToNew() {
  const form = document.getElementById("createForm");
  form.reset();

  // default: goshuin yes
  const yesRadio = form.querySelector('input[name="goshuin"][value="yes"]');
  if (yesRadio) yesRadio.checked = true;

  document.getElementById("editId").value = "";
  setEditMode(false);

  updateGoshuinTypeVisibility();
  updateMemoCount();
}

function fillForm(v) {
  const form = document.getElementById("createForm");

  form.shrine.value = v.shrine || "";
  form.prefecture.value = v.prefecture || "";
  form.visitDate.value = v.visitDate || "";
  form.memo.value = v.memo || "";

  // blessings
  form.querySelectorAll('input[name="blessings"]').forEach(cb => {
    cb.checked = Array.isArray(v.blessings) && v.blessings.includes(cb.value);
  });

  // goshuin
  form.querySelector(`input[name="goshuin"][value="${v.goshuin ? "yes" : "no"}"]`).checked = true;
  updateGoshuinTypeVisibility();

  // goshuinTypes
  form.querySelectorAll('input[name="goshuinTypes"]').forEach(cb => {
    cb.checked = Array.isArray(v.goshuinTypes) && v.goshuinTypes.includes(cb.value);
  });

  updateMemoCount();
}

async function fetchList() {
  const { ok, data } = await apiGet("/api/visit/list");
  return ok ? (data.visits || []) : [];
}

async function fetchOne(id) {
  const { ok, data } = await apiGet(`/api/visit/show/${id}`);
  return ok ? data : null;
}

function renderList(visits) {
  const root = document.getElementById("list");
  if (!visits.length) {
    root.innerHTML = "<p>まだ記録がありません。</p>";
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
        <button class="btn-sub" data-edit="${v.id}">編集</button>
        <button class="btn-danger" data-del="${v.id}">削除</button>
      </div>
    </div>
  `).join("");

  root.querySelectorAll("[data-del]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.del;
      await apiPost(`/api/visit/delete/${id}`, {});
      await refresh();

      // 如果删掉正在编辑的条目，退出编辑
      if (document.getElementById("editId").value === String(id)) {
        clearFormToNew();
      }
    });
  });

  root.querySelectorAll("[data-edit]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.edit;
      const v = await fetchOne(id);
      if (!v) return;

      document.getElementById("editId").value = String(id);
      fillForm(v);
      setEditMode(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

async function refresh() {
  const visits = await fetchList();
  renderList(visits);
}

function bindEvents() {
  // goshuin show/hide
  document.querySelectorAll('input[name="goshuin"]').forEach(r => {
    r.addEventListener("change", updateGoshuinTypeVisibility);
  });
  updateGoshuinTypeVisibility();

  // memo count
  const memoEl = document.getElementById("memo");
  memoEl.addEventListener("input", updateMemoCount);
  updateMemoCount();

  // cancel edit
  document.getElementById("cancelEditBtn").addEventListener("click", () => {
    clearFormToNew();
    // URL 里有 ?edit= 的话，顺便清掉（不刷新页面）
    const url = new URL(location.href);
    url.searchParams.delete("edit");
    history.replaceState(null, "", url.toString());
  });

  // submit
  document.getElementById("createForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);

    const memo = String(fd.get("memo") || "");
    if (memo.length > 140) {
      alert("メモは140字までです。");
      return;
    }

    const editId = String(fd.get("editId") || "");
    const url = editId ? `/api/visit/update/${editId}` : "/api/visit/create";

    const { ok, data } = await apiPost(url, fd);

    if (!ok) {
      if (data?.error === "memo_too_long") alert("メモは140字までです。");
      else alert("保存に失敗しました。必須項目を確認してください。");
      return;
    }

    await refresh();
    clearFormToNew();
  });
}

async function bootEditFromQuery() {
  const params = new URLSearchParams(location.search);
  const edit = params.get("edit");
  if (!edit) return;

  const v = await fetchOne(edit);
  if (!v) return;

  document.getElementById("editId").value = String(edit);
  fillForm(v);
  setEditMode(true);
}

(async function boot() {
  bindEvents();
  await refresh();
  await bootEditFromQuery();
})();
