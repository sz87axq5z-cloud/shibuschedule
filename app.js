// 設定: Google Apps Script（GAS）のWebアプリURLを設定してください
// 例: https://script.google.com/macros/s/xxxxxxxxxxxxxxxx/exec
const GAS_ENDPOINT = "https://script.google.com/macros/s/REPLACE_WITH_YOUR_DEPLOY_ID/exec"; // TODO: 差し替え

// DOM取得
const form = document.getElementById("schedule-form");
const slotsContainer = document.getElementById("slots");
const addSlotBtn = document.getElementById("add-slot");
const submitBtn = document.getElementById("submit");
const errorBox = document.getElementById("form-error");
const userIdInput = document.getElementById("user_id");

function getUserIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("user_id") || params.get("uid") || "";
}

function setUserId() {
  const uid = getUserIdFromURL();
  if (uid) userIdInput.value = uid;
}

// 15分刻みの時刻オプション生成（00:00〜23:45）。セレクトはネイティブUIでループしません
function buildTimeSelect(defaultValue = "") {
  const select = document.createElement("select");
  select.className = "select";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "-- : --";
  placeholder.disabled = true;
  placeholder.selected = !defaultValue;
  select.appendChild(placeholder);

  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      const hh = String(h).padStart(2, "0");
      const mm = String(m).padStart(2, "0");
      const val = `${hh}:${mm}`;
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = val;
      if (defaultValue === val) opt.selected = true;
      select.appendChild(opt);
    }
  }
  return select;
}

function createSlotRow(defaults = {}) {
  const row = document.createElement("div");
  row.className = "slot-row";

  const dateCell = document.createElement("div");
  dateCell.className = "cell-date";
  const dateInput = document.createElement("input");
  dateInput.type = "date";
  dateInput.className = "input";
  dateInput.inputMode = "numeric";
  dateInput.placeholder = "日付";
  if (defaults.date) dateInput.value = defaults.date;
  dateCell.appendChild(dateInput);

  const startCell = document.createElement("div");
  startCell.className = "cell-start";
  const startInput = buildTimeSelect(defaults.start || "");
  startCell.appendChild(startInput);

  const endCell = document.createElement("div");
  endCell.className = "cell-end";
  const endInput = buildTimeSelect(defaults.end || "");
  endCell.appendChild(endInput);

  const actionsCell = document.createElement("div");
  actionsCell.className = "cell-actions";
  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "btn btn-danger";
  removeBtn.textContent = "削除";
  removeBtn.addEventListener("click", () => {
    row.remove();
  });
  actionsCell.appendChild(removeBtn);

  row.appendChild(dateCell);
  row.appendChild(startCell);
  row.appendChild(endCell);
  row.appendChild(actionsCell);

  return { row, dateInput, startInput, endInput };
}

function addSlot(defaults = {}) {
  const { row } = createSlotRow(defaults);
  slotsContainer.appendChild(row);
}

function initializeSlots() {
  // 初期で3枠
  for (let i = 0; i < 3; i++) addSlot();
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = !message;
}

function collectSlots() {
  const rows = Array.from(slotsContainer.querySelectorAll(".slot-row"));
  const slots = [];
  for (const r of rows) {
    const dateEl = r.querySelector('input[type="date"]');
    const startEl = r.querySelector('.cell-start select');
    const endEl = r.querySelector('.cell-end select');
    const date = (dateEl?.value || "").trim();
    const start = (startEl?.value || "").trim();
    const end = (endEl?.value || "").trim();

    // すべて空ならスキップ
    if (!date && !start && !end) continue;

    // 必須チェック
    if (!date || !start || !end) {
      throw new Error("スロット行に未入力があります（空の行はOK、入力する場合は日付・開始・終了すべて必須）");
    }

    // 15分刻みはセレクトで担保。念のためガード
    const mmStart = parseInt(start.split(":")[1] || "0", 10);
    const mmEnd = parseInt(end.split(":")[1] || "0", 10);
    if (mmStart % 15 !== 0 || mmEnd % 15 !== 0) {
      throw new Error("時刻は15分刻みで入力してください（例: 09:00, 09:15, 09:30, 09:45）");
    }

    // 時間整合性
    if (start >= end) {
      throw new Error("開始時刻は終了時刻より前にしてください");
    }

    slots.push({ date, start, end });
  }
  return slots;
}

async function submitForm(event) {
  event.preventDefault();
  showError("");

  const title = document.getElementById("title").value.trim();
  const note = document.getElementById("note").value.trim();
  const user_id = userIdInput.value.trim();

  if (!title) {
    showError("スケジュール名を入力してください");
    return;
  }
  if (!user_id) {
    showError("ユーザーIDが見つかりません。URLに user_id= を付与するか、hiddenに設定してください。");
    return;
  }

  let slots;
  try {
    slots = collectSlots();
  } catch (e) {
    showError(e.message);
    return;
  }
  if (slots.length === 0) {
    showError("少なくとも1つのスロットを入力してください");
    return;
  }

  const payload = { user_id, title, slots, note };

  // 送信UI制御
  submitBtn.disabled = true;
  submitBtn.textContent = "送信中...";

  try {
    const res = await fetch(GAS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      // GAS側でCORS許可が必要です
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`サーバーエラー: ${res.status} ${text}`);
    }

    // 成功ハンドリング（必要に応じて遷移）
    alert("送信が完了しました。ありがとうございました。");
    form.reset();
    slotsContainer.innerHTML = "";
    initializeSlots();
    setUserId(); // reset後hidden再設定
  } catch (err) {
    showError(err.message || "送信に失敗しました。時間をおいて再度お試しください。");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "送信する";
  }
}

function init() {
  setUserId();
  initializeSlots();
  addSlotBtn.addEventListener("click", () => addSlot());
  form.addEventListener("submit", submitForm);
}

window.addEventListener("DOMContentLoaded", init);
