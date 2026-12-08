import { encryptPayload, decryptPayload } from './crypto.js';
import { getDistanceMeters, getGridCellId, getNeighborGridIds } from './geo_grid.js';
import { packVaultData, encodeToShareUrl, decodePayloadInput } from './payload_packer.js';
import { MapController } from './map_ui.js';

let targetLat = null, targetLon = null, currentPkg = null, watchId = null, isUnlocked = false;
const $ = id => document.getElementById(id);

function playUnlockChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch (_) {}
}

const mapCtrl = new MapController('map', (lat, lon) => {
  targetLat = lat;
  targetLon = lon;
  const r = Number($('radius-slider').value);
  mapCtrl.setTargetZone(lat, lon, r, false);
  $('gps-status').textContent = `📍 เลือกเป้าหมายแล้ว: ${lat.toFixed(5)}, ${lon.toFixed(5)} (รัศมี ${r} ม.)`;
});

$('tab-create').onclick = () => switchTab('create');
$('tab-open').onclick = () => switchTab('open');
function switchTab(mode) {
  $('tab-create').classList.toggle('active', mode === 'create');
  $('tab-open').classList.toggle('active', mode === 'open');
  $('view-create').classList.toggle('hidden', mode !== 'create');
  $('view-open').classList.toggle('hidden', mode !== 'open');
  mapCtrl.selectable = (mode === 'create');
}

$('radius-slider').oninput = e => {
  $('radius-val').textContent = e.target.value;
  if (targetLat !== null) mapCtrl.setTargetZone(targetLat, targetLon, Number(e.target.value));
};

$('btn-lock').onclick = async () => {
  if (targetLat === null) return alert('กรุณาคลิกเลือกโซนเป้าหมายบนแผนที่ก่อนครับ');
  const radius = Number($('radius-slider').value);
  const mode = $('vault-mode').value;
  const pin = $('optional-pin').value;
  const text = $('secret-text').value;
  const file = $('secret-image').files[0];

  let imgData = null;
  if (file) imgData = await new Promise(res => {
    const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file);
  });

  const gridId = getGridCellId(targetLat, targetLon, radius);
  const cryptoBox = await encryptPayload({ text, imgData }, gridId, pin);
  const meta = { owner: $('owner-name').value, recipient: $('recipient-name').value, title: $('quest-title').value };
  const pkg = packVaultData(meta, cryptoBox, mode, targetLat, targetLon, radius);

  const shareUrl = encodeToShareUrl(pkg);
  $('export-box').classList.remove('hidden');
  window._lastPkg = pkg;

  if (shareUrl.length > 8000) {
    $('share-link').value = '⚠️ ไฟล์รูปภาพมีขนาดใหญ่เกินกว่าจะส่งเป็นลิงก์ กรุณากดปุ่ม "โหลดไฟล์ .geovault" ด้านล่างเพื่อส่งให้เพื่อนแทนครับ';
    $('btn-copy').disabled = true;
  } else {
    $('share-link').value = shareUrl;
    $('btn-copy').disabled = false;
  }
};

$('btn-copy').onclick = () => { navigator.clipboard.writeText($('share-link').value); alert('คัดลอกลิงก์แล้ว!'); };
$('btn-download').onclick = () => {
  const blob = new Blob([JSON.stringify(window._lastPkg, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mission.geovault'; a.click();
};

function loadPackage(raw) {
  currentPkg = decodePayloadInput(raw);
  isUnlocked = false;
  $('quest-meta').classList.remove('hidden');
  $('quest-meta').innerHTML = `📦 <b>ภารกิจ:</b> ${currentPkg.meta.title}<br>👤 <b>จาก:</b> ${currentPkg.meta.owner} | 🎯 <b>ถึง:</b> ${currentPkg.meta.recipient}<br>🛡️ <b>โหมด:</b> ${currentPkg.mode}`;
  mapCtrl.clearTargetZone();
  $('radar-box').classList.toggle('hidden', currentPkg.mode !== '2.5');
  if (currentPkg.mode === '2' && currentPkg.target) {
    mapCtrl.setTargetZone(currentPkg.target.lat, currentPkg.target.lon, currentPkg.radius, false);
  }
}

$('upload-vault').onchange = async e => {
  const txt = await e.target.files[0].text();
  $('paste-payload').value = txt;
  loadPackage(txt);
};

$('btn-watch').onclick = async () => {
  if (!currentPkg && $('paste-payload').value) loadPackage($('paste-payload').value);
  if (!currentPkg) return alert('กรุณาวางลิงก์หรืออัปโหลดไฟล์ .geovault ก่อน');
  if ('wakeLock' in navigator) navigator.wakeLock.request('screen').catch(() => {});
  if (watchId) navigator.geolocation.clearWatch(watchId);

  watchId = navigator.geolocation.watchPosition(async pos => {
    const { latitude: lat, longitude: lon } = pos.coords;
    const tLat = currentPkg.target?.lat ?? null;
    const tLon = currentPkg.target?.lon ?? null;
    mapCtrl.updateUserPosition(lat, lon, currentPkg.mode === '2' ? tLat : null, currentPkg.mode === '2' ? tLon : null);

    if (tLat !== null) {
      const dist = Math.round(getDistanceMeters(lat, lon, tLat, tLon));
      if (currentPkg.mode === '2') $('gps-status').textContent = `🧭 ระยะห่างจากจุดปลดล็อก: ${dist} เมตร`;
      if (currentPkg.mode === '2.5') {
        const heat = Math.max(5, Math.min(100, Math.round(100 - (dist / (currentPkg.radius * 5)) * 100)));
        $('heat-fill').style.width = `${heat}%`;
        $('heat-text').textContent = heat > 80 ? '🔥 ร้อนจัด (ใกล้มากแล้ว!)' : heat > 40 ? '☀️ อุ่นขึ้น' : '❄️ เย็นเฉียบ';
      }
    } else {
      $('gps-status').textContent = `🕵️ โหมดลับ: กำลังสแกนพื้นที่ปัจจุบัน (${lat.toFixed(4)}, ${lon.toFixed(4)})`;
    }

    if (isUnlocked) return;
    const candidateGrids = getNeighborGridIds(lat, lon, currentPkg.radius);
    for (const gid of candidateGrids) {
      try {
        const secret = await decryptPayload(currentPkg.crypto, gid, $('unlock-pin').value);
        isUnlocked = true;
        playUnlockChime();
        if (tLat !== null) mapCtrl.setTargetZone(tLat, tLon, currentPkg.radius, true);
        if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
        $('unlocked-meta').innerHTML = `<p>จาก: <b>${currentPkg.meta.owner}</b> | ภารกิจ: <b>${currentPkg.meta.title}</b></p>`;
        $('unlocked-text').textContent = secret.text || '(ไม่มีข้อความ)';
        $('unlocked-img').classList.add('hidden');
        if (secret.imgData) { $('unlocked-img').src = secret.imgData; $('unlocked-img').classList.remove('hidden'); }
        $('unlock-modal').classList.remove('hidden');
        break;
      } catch (_) {}
    }
  }, err => alert('ไม่สามารถเข้าถึง GPS ได้: ' + err.message), { enableHighAccuracy: true });
};

$('btn-close-modal').onclick = () => $('unlock-modal').classList.add('hidden');
if (window.location.hash.includes('#vault=')) { switchTab('open'); loadPackage(window.location.href); }
