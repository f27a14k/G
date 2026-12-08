/**
 * Zero-Storage Keyless WebCrypto Vault (AES-256-GCM + PBKDF2)
 * Derives ephemeral keys directly from environmental context strings without storing keys.
 */
class VaultCrypto {
  static async deriveKeyFromContext(contextString, saltBytes) {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      "raw",
      enc.encode(contextString),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    return window.crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: saltBytes,
        iterations: 250000,
        hash: "SHA-256"
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  static async sealPayload(plaintext, contextString) {
    const enc = new TextEncoder();
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const key = await this.deriveKeyFromContext(contextString, salt);

    const cipherBuffer = await window.crypto.subtle.encrypt(
      { name: "AES-GCM", iv: iv },
      key,
      enc.encode(plaintext)
    );

    return JSON.stringify({
      v: "1.0-GEOVAULT",
      s: this.bufToHex(salt),
      i: this.bufToHex(iv),
      c: this.bufToHex(new Uint8Array(cipherBuffer))
    });
  }

  static async openPayload(vaultJsonStr, contextString) {
    const payload = JSON.parse(vaultJsonStr);
    const salt = this.hexToBuf(payload.s);
    const iv = this.hexToBuf(payload.i);
    const cipherBytes = this.hexToBuf(payload.c);
    const key = await this.deriveKeyFromContext(contextString, salt);

    const plainBuffer = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv },
      key,
      cipherBytes
    );

    return new TextDecoder().decode(plainBuffer);
  }

  static bufToHex(buf) {
    return Array.from(buf).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  static hexToBuf(hex) {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
    }
    return bytes;
  }
}

window.VaultCrypto = VaultCrypto;
