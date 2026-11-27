chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "GET_OTP_LIST") {
    getOtpList()
      .then((items) => sendResponse({ ok: true, items }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true; // Keep message channel open for async crypto work.
  }

  if (message?.type === "VALIDATE_SECRET") {
    validateAndGenerate(message.secret, message.period, message.digits)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }
});

async function getOtpList() {
  const { accounts = [] } = await chrome.storage.sync.get(["accounts"]);

  return Promise.all(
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
}

async function validateAndGenerate(secret, period = 30, digits = 6) {
  return generateTotp(String(secret), Number(period) || 30, Number(digits) || 6);
}

function secondsRemainingInPeriod(period) {
  const nowSec = Math.floor(Date.now() / 1000);
  return period - (nowSec % period);
}

function base32ToBytes(base32) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = base32.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");
  if (!clean) {
    throw new Error("Secret key tidak boleh kosong.");
  }

  let bits = "";
  for (const char of clean) {
    const val = alphabet.indexOf(char);
    if (val === -1) {
      throw new Error("Secret Base32 tidak valid. Gunakan hanya huruf A-Z dan angka 2-7.");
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
