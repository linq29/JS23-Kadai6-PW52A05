// HTMLに埋め込む文字列を安全にする（XSS対策）
function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// GET API呼び出し（JSONを想定）
async function apiGet(url) {
  const res = await fetch(url);
  try {
    const data = await res.json();
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: { error: "invalid_json" } };
  }
}

// POST API呼び出し（フォーム送信用）
// bodyParams は FormData または {key:value} を受け取れるようにする
async function apiPost(url, bodyParams) {
  let body;

  // FormData の場合は URLSearchParams に変換（サーバー側が urlencoded を受けるため）
  if (bodyParams instanceof FormData) {
    body = new URLSearchParams();
    for (const [k, v] of bodyParams.entries()) {
      body.append(k, String(v));
    }
  } else {
    body = new URLSearchParams(bodyParams);
  }

  const res = await fetch(url, {
    method: "POST",
    body,
  });

  try {
    const data = await res.json();
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: { error: "invalid_json" } };
  }
}

// 編集モード表示の切り替え
function setEditMode(on) {
  document.getElementById("cancelEditBtn").style.display = on ? "inline-block" : "none";
  document.getElementById("submitBtn").textContent = on ? "更新" : "保存";
  document.getElementById("formTitle").textContent = on ? "記録を編集" : "今日はどの神社にお参りしました？";
}

// メモの文字数カウント更新
function updateMemoCount() {
  const memoEl = document.getElementById("memo");
  const countEl = document.getElementById("memoCount");
  countEl.textContent = String(memoEl.value.length);
}

// 御朱印「あり/なし」で形式入力欄を表示/非表示
function updateGoshuinTypeVisibility() {
  const yes = document.querySelector('input[name="goshuin"][value="yes"]').checked;
  const wrap = document.getElementById("goshuinTypeWrap");
  wrap.style.display = yes ? "block" : "none";

  // 「なし」の場合は形式のチェックを外す（送信されないようにする）
  if (!yes) {
    wrap.querySelectorAll('input[name="goshuinTypes"]').forEach(cb => (cb.checked = false));
  }
}

// フォームを「新規登録」状態に戻す
function clearFormToNew() {
  const form = document.getElementById("createForm");
  form.reset();

  // デフォルトは御朱印「あり」
  const yesRadio = form.querySelector('input[name="goshuin"][value="yes"]');
  if (yesRadio) yesRadio.checked = true;

  // 編集IDをクリア
  document.getElementById("editId").value = "";
  setEditMode(false);

  // UI更新
  updateGoshuinTypeVisibility();
  updateMemoCount();
}

// 取得した1件データをフォームに反映
function fillForm(v) {
  const form = document.getElementById("createForm");

  form.shrine.value = v.shrine || "";
  form.prefecture.value = v.prefecture || "";
  form.visitDate.value = v.visitDate || "";
  form.memo.value = v.memo || "";

  // ご利益（複数）
  form.querySelectorAll('input[name="blessings"]').forEach(cb => {
    cb.checked = Array.isArray(v.blessings) && v.blessings.includes(cb.value);
  });

  // 御朱印
  const goshuinValue = v.goshuin ? "yes" : "no";
  const goshuinRadio = form.querySelector(`input[name="goshuin"][value="${goshuinValue}"]`);
  if (goshuinRadio) goshuinRadio.checked = true;

  updateGoshuinTypeVisibility();

  // 御朱印の形式（複数）
  form.querySelectorAll('input[name="goshuinTypes"]').forEach(cb => {
    cb.checked = Array.isArray(v.goshuinTypes) && v.goshuinTypes.includes(cb.value);
  });

  updateMemoCount();
}

// 一覧データを取得
async function fetchList() {
  const { ok, data } = await apiGet("/api/visit/list");
  return ok ? (data.visits || []) : [];
}

// 1件データを取得
async function fetchOne(id) {
  const { ok, data } = await apiGet(`/api/visit/show/${id}`);
  return ok ? data : null;
}

// 一覧を描画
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
      <div>
        御朱印：${v.goshuin ? "あり" : "なし"}
        ${v.goshuin && (v.goshuinTypes || []).length ? `（${(v.goshuinTypes || []).map(escapeHtml).join("、")}）` : ""}
      </div>
      ${v.memo ? `<div class="memo">${escapeHtml(v.memo)}</div>` : ""}
      <div class="actions">
        <button type="button" class="btn-sub" data-edit="${v.id}">編集</button>
        <button type="button" class="btn-danger" data-del="${v.id}">削除</button>
      </div>
    </div>
  `).join("");

  // 削除ボタン
  root.querySelectorAll("[data-del]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.del;

      await apiPost(`/api/visit/delete/${id}`, {});
      await refresh();

      // 編集中の対象を消した場合はフォームも初期化
      if (document.getElementById("editId").value === String(id)) {
        clearFormToNew();
      }
    });
  });

  // 編集ボタン
  root.querySelectorAll("[data-edit]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.edit;
      const v = await fetchOne(id);
      if (!v) return;

      document.getElementById("editId").value = String(id);
      fillForm(v);
      setEditMode(true);

      // 画面上部へ移動
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

// 一覧の再取得と再描画
async function refresh() {
  const visits = await fetchList();
  renderList(visits);
}

// イベント登録
function bindEvents() {
  // 御朱印の表示制御
  document.querySelectorAll('input[name="goshuin"]').forEach(r => {
    r.addEventListener("change", updateGoshuinTypeVisibility);
  });
  updateGoshuinTypeVisibility();

  // メモ文字数
  const memoEl = document.getElementById("memo");
  memoEl.addEventListener("input", updateMemoCount);
  updateMemoCount();

  // 編集キャンセル
  document.getElementById("cancelEditBtn").addEventListener("click", () => {
    clearFormToNew();

    // URL に ?edit= がある場合は削除（ページ遷移なし）
    const url = new URL(location.href);
    url.searchParams.delete("edit");
    history.replaceState(null, "", url.toString());
  });

  // フォーム送信（新規 or 更新）
  document.getElementById("createForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);

    // フロント側でも軽くチェック（サーバー側でも検証済み）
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

// URL の ?edit= から編集対象を自動読み込み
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

// 起動処理
(async function boot() {
  bindEvents();
  await refresh();
  await bootEditFromQuery();
})();