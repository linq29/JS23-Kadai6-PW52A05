async function fetchList(params = {}) {
  const qs = new URLSearchParams(params);
  const res = await fetch(`/api/visit/list?${qs.toString()}`);
  const data = await res.json();
  return data.visits || [];
}

function render(visits) {
  const root = document.getElementById("list");
  if (!visits.length) {
    root.innerHTML = "<p>暂无记录</p>";
    return;
  }

  root.innerHTML = visits.map(v => `
    <div class="card">
      <div class="row">
        <strong>${escapeHtml(v.shrine)}</strong>
        <span>${escapeHtml(v.visitDate || "")}</span>
      </div>
      <div>地域：${escapeHtml(v.prefecture)}</div>
      <div>利益：${(v.blessings || []).map(escapeHtml).join("、")}</div>
      <div>朱印：${v.goshuin ? "有" : "无"}</div>
      ${v.memo ? `<div class="memo">${escapeHtml(v.memo)}</div>` : ""}
      <button data-id="${v.id}" class="deleteBtn">删除</button>
    </div>
  `).join("");

  document.querySelectorAll(".deleteBtn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      await fetch(`/api/visit/delete/${id}`, { method: "POST" });
      await refresh();
    });
  });
}

async function refresh(params) {
  const visits = await fetchList(params);
  render(visits);
}

document.getElementById("createForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const fd = new FormData(form);

  const res = await fetch("/api/visit/create", {
    method: "POST",
    body: new URLSearchParams(fd)
  });

  if (!res.ok) {
    alert("保存失败：必填项是否都填了？");
    return;
  }
  form.reset();
  // 默认朱印有
  form.querySelector('input[name="goshuin"][value="yes"]').checked = true;
  await refresh();
});

document.getElementById("filterForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  const params = Object.fromEntries(fd.entries());
  await refresh(params);
});

document.getElementById("resetBtn").addEventListener("click", async () => {
  document.getElementById("filterForm").reset();
  await refresh();
});

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

refresh();
