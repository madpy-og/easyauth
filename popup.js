const themeToggle = document.getElementById("themeToggle");
const addToggle = document.getElementById("addToggle");
const addPanel = document.getElementById("addPanel");
const addForm = document.getElementById("addForm");
const cancelAddBtn = document.getElementById("cancelAddBtn");
const secretInput = document.getElementById("secretInput");
const issuerInput = document.getElementById("issuerInput");
const accountInput = document.getElementById("accountInput");
const stateBox = document.getElementById("stateBox");
const stateMessage = document.getElementById("stateMessage");
const stateActionBtn = document.getElementById("stateActionBtn");
const otpListEl = document.getElementById("otpList");

let countdownInterval = null;
let currentItems = [];

document.addEventListener("DOMContentLoaded", init);
themeToggle.addEventListener("click", toggleTheme);
addToggle.addEventListener("click", () => setAddOpen(addPanel.hidden));
cancelAddBtn.addEventListener("click", () => {
  setAddOpen(false);
  addToggle.focus();
});
addForm.addEventListener("submit", handleAddAccount);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !addPanel.hidden) {
    setAddOpen(false);
    addToggle.focus();
  }
});

async function init() {
  const { theme } = await chrome.storage.local.get(["theme"]);
  applyTheme(theme === "dark" ? "dark" : "light");
  loadOtpCodes();
}

function applyTheme(theme) {
  if (theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
    themeToggle.setAttribute("aria-pressed", "true");
    themeToggle.setAttribute("aria-label", "Ganti ke mode terang");
  } else {
    document.documentElement.removeAttribute("data-theme");
    themeToggle.setAttribute("aria-pressed", "false");
    themeToggle.setAttribute("aria-label", "Ganti ke mode gelap");
  }
}

async function toggleTheme() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const nextTheme = isDark ? "light" : "dark";
  applyTheme(nextTheme);
  await chrome.storage.local.set({ theme: nextTheme });
}

function setAddOpen(open) {
  addPanel.hidden = !open;
  addToggle.setAttribute("aria-expanded", String(open));
  if (open) {
    secretInput.focus();
  }
}

function parseOtpInput(rawSecret, rawIssuer, rawAccount) {
  const trimmed = rawSecret.trim();

  if (trimmed.toLowerCase().startsWith("otpauth://")) {
    const url = new URL(trimmed);
    const label = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
    const [labelIssuer, labelAccount] = label.includes(":")
      ? label.split(":", 2)
      : [label, ""];

    const secret = url.searchParams.get("secret") || "";
    const issuer = rawIssuer.trim() || url.searchParams.get("issuer") || labelIssuer || "Akun";
    const account = rawAccount.trim() || labelAccount || "";
    const period = Number(url.searchParams.get("period")) || 30;
    const digits = Number(url.searchParams.get("digits")) || 6;

    return { issuer, account, secret, period, digits };
  }

  return {
    issuer: rawIssuer.trim() || "Akun",
    account: rawAccount.trim(),
    secret: trimmed,
    period: 30,
    digits: 6
  };
}

async function handleAddAccount(event) {
  event.preventDefault();

  let parsed;
  try {
    parsed = parseOtpInput(secretInput.value, issuerInput.value, accountInput.value);
  } catch {
    showState("error", "Format link otpauth:// tidak valid.");
    secretInput.focus();
    return;
  }

  try {
    const cleanSecret = normalizeBase32(parsed.secret);
    await generateTotp(cleanSecret, parsed.period, parsed.digits);

    const { accounts = [] } = await chrome.storage.sync.get(["accounts"]);
    const newAccount = {
      id: crypto.randomUUID(),
      issuer: parsed.issuer,
      account: parsed.account,
      secret: cleanSecret,
      period: parsed.period,
      digits: parsed.digits
    };

    await chrome.storage.sync.set({ accounts: [...accounts, newAccount] });
    addForm.reset();
    setAddOpen(false);
    loadOtpCodes();
  } catch (err) {
    showState("error", err.message || "Secret key tidak valid.");
    secretInput.focus();
  }
}

async function deleteAccount(id) {
  const { accounts = [] } = await chrome.storage.sync.get(["accounts"]);
  const next = accounts.filter((item) => item.id !== id);
  await chrome.storage.sync.set({ accounts: next });
  loadOtpCodes();
}

function showState(kind, message, actionLabel = "", onAction = null) {
  stateBox.hidden = false;
  stateBox.setAttribute("data-kind", kind);
  stateMessage.textContent = message;

  if (actionLabel && typeof onAction === "function") {
    stateActionBtn.hidden = false;
    stateActionBtn.textContent = actionLabel;
    stateActionBtn.onclick = onAction;
  } else {
    stateActionBtn.hidden = true;
    stateActionBtn.onclick = null;
  }
}

function hideState() {
  stateBox.hidden = true;
  stateBox.removeAttribute("data-kind");
  stateActionBtn.hidden = true;
  stateActionBtn.onclick = null;
}

async function loadOtpCodes() {
  clearInterval(countdownInterval);
  showState("loading", "Menghitung kode OTP...");

  try {
    const { accounts = [] } = await chrome.storage.sync.get(["accounts"]);
    currentItems = await Promise.all(
      accounts.map(async (item) => {
        const period = Number(item.period) > 0 ? Number(item.period) : 30;
        const digits = Number(item.digits) > 0 ? Number(item.digits) : 6;
        const code = await generateTotp(String(item.secret), period, digits);

        return {
          id: item.id,
          issuer: String(item.issuer || "Akun"),
          account: String(item.account || ""),
          code,
          period,
          expiresIn: secondsRemainingInPeriod(period)
        };
      })
    );

    if (currentItems.length === 0) {
      otpListEl.innerHTML = "";
      showState("empty", "Belum ada akun 2FA tersimpan.", "Tambah Akun", () => setAddOpen(true));
      return;
    }

    hideState();
    renderOtpList(currentItems);
  } catch (err) {
    otpListEl.innerHTML = "";
    showState("error", err.message || "Gagal memuat akun OTP.", "Coba Lagi", loadOtpCodes);
  }
}

function renderOtpList(items) {
  clearInterval(countdownInterval);
  otpListEl.innerHTML = "";

  items.forEach((item, index) => {
    const li = document.createElement("li");
    li.className = "otp-card";

    const meta = document.createElement("div");
    meta.className = "otp-meta";

    const issuerEl = document.createElement("span");
    issuerEl.className = "otp-issuer";
    issuerEl.textContent = item.issuer;
    meta.appendChild(issuerEl);

    if (item.account) {
      const accountEl = document.createElement("span");
      accountEl.className = "otp-account";
      accountEl.textContent = item.account;
      meta.appendChild(accountEl);
    }

    const timerEl = document.createElement("span");
    timerEl.className = "otp-timer";
    timerEl.dataset.index = String(index);
    timerEl.textContent = `Sisa ${item.expiresIn} detik`;
    meta.appendChild(timerEl);

    const actions = document.createElement("div");
    actions.className = "otp-actions";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "copy-code-btn";
    copyBtn.setAttribute("aria-label", `Salin kode OTP ${item.issuer}: ${item.code}`);

    const digitsEl = document.createElement("span");
    digitsEl.className = "otp-digits";
    digitsEl.textContent = formatOtpCode(item.code);

    const hintEl = document.createElement("span");
    hintEl.className = "copy-hint";
    hintEl.textContent = "Salin";

    copyBtn.appendChild(digitsEl);
    copyBtn.appendChild(hintEl);

    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(item.code);
        hintEl.textContent = "Tersalin";
        setTimeout(() => {
          hintEl.textContent = "Salin";
        }, 1500);
      } catch {
        showState("error", "Gagal menyalin kode ke clipboard.");
      }
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "delete-btn";
    delBtn.setAttribute("aria-label", `Hapus akun ${item.issuer}`);
    delBtn.title = `Hapus ${item.issuer}`;
    delBtn.innerHTML = `<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>`;
    delBtn.addEventListener("click", () => deleteAccount(item.id));

    actions.appendChild(copyBtn);
    actions.appendChild(delBtn);

    li.appendChild(meta);
    li.appendChild(actions);
    otpListEl.appendChild(li);
  });

  countdownInterval = setInterval(() => {
    let needsRefresh = false;

    currentItems.forEach((item, index) => {
      item.expiresIn -= 1;
      const timerEl = otpListEl.querySelector(`.otp-timer[data-index="${index}"]`);
      if (timerEl) {
        timerEl.textContent = `Sisa ${Math.max(item.expiresIn, 0)} detik`;
      }
      if (item.expiresIn <= 0) {
        needsRefresh = true;
      }
    });

    if (needsRefresh) {
      clearInterval(countdownInterval);
      loadOtpCodes();
    }
  }, 1000);
}

function formatOtpCode(code) {
  const clean = String(code).trim();
  if (clean.length === 6) {
    return `${clean.slice(0, 3)} ${clean.slice(3)}`;
  }
  return clean;
}

function secondsRemainingInPeriod(period) {
  const nowSec = Math.floor(Date.now() / 1000);
  return period - (nowSec % period);
}

function normalizeBase32(base32) {
  const clean = String(base32 || "")
    .toUpperCase()
    .replace(/[\s-]+/g, "")
    .replace(/=+$/, "");

  if (!clean) {
    throw new Error("Secret key tidak boleh kosong.");
  }

  return clean;
}

function base32ToBytes(base32) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = normalizeBase32(base32);
  let bits = "";

  for (const char of clean) {
    const val = alphabet.indexOf(char);
    if (val === -1) {
      throw new Error(`Karakter "${char}" tidak valid untuk Base32 (hanya A-Z dan 2-7).`);
    }
    bits += val.toString(2).padStart(5, "0");
  }

  const bytes = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  }
  return bytes;
}

async function generateTotp(secretBase32, period = 30, digits = 6) {
  const keyBytes = base32ToBytes(secretBase32);
  const counter = Math.floor(Date.now() / 1000 / period);
  const buffer = new ArrayBuffer(8);
  new DataView(buffer).setUint32(4, counter, false);

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );

  const hmac = new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, buffer));
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return (binary % 10 ** digits).toString().padStart(digits, "0");
}
