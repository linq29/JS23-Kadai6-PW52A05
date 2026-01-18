function updateGoshuinTypeVisibility() {
  const yes = document.querySelector('input[name="goshuin"][value="yes"]').checked;
  const wrap = document.getElementById("goshuinTypeWrap");
  wrap.style.display = yes ? "block" : "none";
  if (!yes) {
    wrap.querySelectorAll('input[name="goshuinTypes"]').forEach(cb => cb.checked = false);
  }
}

function updateMemoCount() {
  const memoEl = document.getElementById("memo");
  const countEl = document.getElementById("memoCount");
  countEl.textContent = String(memoEl.value.length);
}

function resetFormInputsOnly() {
  const form = document.getElementById("createForm");
  form.reset();

  // 御朱印：あり
  const yesRadio = form.querySelector('input[name="goshuin"][value="yes"]');
  if (yesRadio) yesRadio.checked = true;

  updateGoshuinTypeVisibility();
  updateMemoCount();
}

document.addEventListener("DOMContentLoaded", () => {
  // 御朱印
  document.querySelectorAll('input[name="goshuin"]').forEach(r => {
    r.addEventListener("change", updateGoshuinTypeVisibility);
  });
  updateGoshuinTypeVisibility();

  // メモ字数カウント
  const memoEl = document.getElementById("memo");
  memoEl.addEventListener("input", updateMemoCount);
  updateMemoCount();

  // リセット
  document.getElementById("resetBtn").addEventListener("click", () => {
    resetFormInputsOnly();
  });
});