const enc = new TextEncoder();
const dec = new TextDecoder();

function bufToBase64(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}

function base64ToBuf(b64) {
  return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
}

async function deriveKey(gridCellId, pin, salt) {
  const secretMaterial = `${gridCellId}::${pin || 'NO_PIN'}`;
  const keyMaterial = await crypto.subtle.importKey(
    'raw', enc.encode(secretMaterial), 'PBKDF2', false, ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptPayload(dataObj, gridCellId, pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(gridCellId, pin, salt);
  const plaintext = enc.encode(JSON.stringify(dataObj));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
  return {
    salt: bufToBase64(salt),
    iv: bufToBase64(iv),
    ciphertext: bufToBase64(ciphertext)
  };
}

export async function decryptPayload(encryptedBox, gridCellId, pin) {
  const salt = base64ToBuf(encryptedBox.salt);
  const iv = base64ToBuf(encryptedBox.iv);
  const ciphertext = base64ToBuf(encryptedBox.ciphertext);
  const key = await deriveKey(gridCellId, pin, salt);
  const decryptedBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
  return JSON.parse(dec.decode(decryptedBuf));
}