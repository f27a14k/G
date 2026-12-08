export function packVaultData(meta, cryptoBox, mode, targetLat, targetLon, radius) {
  const pkg = {
    v: '2.5',
    mode,
    meta: {
      owner: meta.owner || 'Anonymous',
      recipient: meta.recipient || 'Anyone',
      title: meta.title || 'Untitled GeoVault',
      created: new Date().toISOString()
    },
    radius,
    crypto: cryptoBox
  };

  if (mode === '2' || mode === '2.5') {
    pkg.target = { lat: targetLat, lon: targetLon };
  }
  return pkg;
}

export function encodeToShareUrl(pkg) {
  const jsonStr = JSON.stringify(pkg);
  const b64 = btoa(unescape(encodeURIComponent(jsonStr)));
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = `vault=${b64}`;
  return url.toString();
}

export function decodePayloadInput(rawInput) {
  let clean = rawInput.trim();
  if (clean.includes('#vault=')) {
    clean = clean.split('#vault=')[1];
  }
  if (clean.startsWith('{')) {
    return JSON.parse(clean);
  }
  const jsonStr = decodeURIComponent(escape(atob(clean)));
  return JSON.parse(jsonStr);
}