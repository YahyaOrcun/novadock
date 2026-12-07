// Spotlight: uygulama, Store uygulaması, dosya, Windows ayarı ve komut araması + hesap makinesi.
// Başlat menüsü kısayolları ve Get-StartApps bir kez taranıp önbelleğe alınır; dosyalar
// Masaüstü / Belgeler / İndirilenler (2 seviye) ve son açılan dosyalardan gelir.

const fs = require('fs');
const path = require('path');
const { app } = require('electron');
const { execFile } = require('child_process');

// Türkçe karakterleri ve büyük/küçük harfi yok sayan karşılaştırma
const fold = s => String(s || '').toLocaleLowerCase('tr')
  .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');

const SKIP = /uninstall|kaldır|readme|beni oku|help|yardım|website|web site|release notes|license|lisans/i;

let apps = [], appsAt = 0, uwp = [], files = [], filesAt = 0;

function walk(dir, depth, out, test, limit) {
  if (depth < 0 || out.length >= limit) return;
  let list;
  try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const d of list) {
    if (out.length >= limit) return;
    if (d.name.startsWith('.') || d.name.startsWith('~$') || /^desktop\.ini$/i.test(d.name)) continue;
    const p = path.join(dir, d.name);
    if (test(d, p)) out.push({ p, dir: d.isDirectory() });
    if (d.isDirectory() && !/^(node_modules|\$recycle\.bin)$/i.test(d.name)) walk(p, depth - 1, out, test, limit);
  }
}

function scanApps() {
  const roots = [
    path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
    path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs')
  ];
  const found = [];
  for (const r of roots) walk(r, 4, found, d => d.isFile() && /\.(lnk|url)$/i.test(d.name), 3000);
  const seen = new Set();
  apps = [];
  for (const f of found) {
    const name = path.basename(f.p).replace(/\.(lnk|url)$/i, '');
    if (SKIP.test(name) || seen.has(fold(name))) continue;
    seen.add(fold(name));
    apps.push({ id: 'app:' + f.p, kind: 'app', title: name, path: f.p, key: fold(name) });
  }
  appsAt = Date.now();
}

// Microsoft Store uygulamaları (Hesap Makinesi, Fotoğraflar, WhatsApp…) Başlat menüsünde kısayol olarak durmaz
function scanUwp() {
  if (process.platform !== 'win32') return;
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    '[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-StartApps | Select-Object Name,AppID | ConvertTo-Json -Compress'],
  { windowsHide: true, timeout: 20000, maxBuffer: 8 * 1024 * 1024 }, (err, out) => {
    if (err) return;
    try {
      let list = JSON.parse(String(out).trim() || '[]');
      if (!Array.isArray(list)) list = [list];
      const have = new Set(apps.map(a => a.key));
      uwp = list.filter(x => x && x.Name && x.AppID && x.AppID.includes('!') && !have.has(fold(x.Name)) && !SKIP.test(x.Name))
        .map(x => ({ id: 'uwp:' + x.AppID, kind: 'uwp', title: x.Name, appId: x.AppID, key: fold(x.Name) }));
    } catch {}
  });
}

function scanFiles() {
  const dirs = ['desktop', 'documents', 'downloads'].map(k => { try { return app.getPath(k); } catch { return null; } }).filter(Boolean);
  const found = [];
  for (const d of [...new Set(dirs)]) walk(d, 2, found, () => true, 6000);
  files = found.map(f => {
    const name = path.basename(f.p);
    return { id: 'file:' + f.p, kind: f.dir ? 'folder' : 'file', title: name, path: f.p, key: fold(name) };
  });
  filesAt = Date.now();
}

const SETTINGS = [
  ['Wi-Fi', 'ms-settings:network-wifi', 'kablosuz internet ag'],
  ['Ağ ve internet', 'ms-settings:network-status', 'ethernet vpn proxy'],
  ['Bluetooth ve cihazlar', 'ms-settings:bluetooth', 'kulaklik fare yazici'],
  ['Ekran', 'ms-settings:display', 'cozunurluk parlaklik monitor gece isigi'],
  ['Ses', 'ms-settings:sound', 'hoparlor mikrofon'],
  ['Bildirimler', 'ms-settings:notifications', 'rahatsiz etme odak'],
  ['Güç ve pil', 'ms-settings:powersleep', 'uyku batarya'],
  ['Depolama', 'ms-settings:storagesense', 'disk alan temizle'],
  ['Yüklü uygulamalar', 'ms-settings:appsfeatures', 'kaldir program'],
  ['Varsayılan uygulamalar', 'ms-settings:defaultapps', 'tarayici'],
  ['Başlangıç uygulamaları', 'ms-settings:startupapps', 'acilis'],
  ['Kişiselleştirme', 'ms-settings:personalization', 'tema arka plan duvar kagidi'],
  ['Renkler ve koyu mod', 'ms-settings:colors', 'karanlik tema'],
  ['Windows Update', 'ms-settings:windowsupdate', 'guncelleme'],
  ['Gizlilik ve güvenlik', 'ms-settings:privacy', 'izin kamera konum'],
  ['Windows Güvenliği', 'windowsdefender:', 'antivirus defender'],
  ['Fare ve dokunmatik yüzey', 'ms-settings:mousetouchpad', 'touchpad'],
  ['Dil ve bölge', 'ms-settings:regionlanguage', 'klavye'],
  ['Tarih ve saat', 'ms-settings:dateandtime', 'saat dilimi'],
  ['Hesap bilgileri', 'ms-settings:yourinfo', 'kullanici'],
  ['Erişilebilirlik', 'ms-settings:easeofaccess', 'buyutec'],
  ['Oyun modu', 'ms-settings:gaming-gamemode', 'oyun']
].map(([title, uri, kw]) => ({ id: 'set:' + uri, kind: 'setting', title, uri, sub: 'Windows Ayarları', key: fold(title), kw: fold(kw) }));

const COMMANDS = [
  ['lock', 'Ekranı kilitle', 'kilit lock'],
  ['displayOff', 'Ekranı kapat', 'monitor uyku'],
  ['emptyTrash', 'Çöp Kutusunu boşalt', 'geri donusum sil'],
  ['trash', 'Çöp Kutusunu aç', 'geri donusum'],
  ['toggleDock', "Dock'u gizle / göster", 'dock'],
  ['settings', 'NovaDock ayarları', 'kontrol paneli dock'],
  ['taskmgr', 'Görev Yöneticisi', 'task manager islem'],
  ['control', 'Denetim Masası', 'control panel']
].map(([cmd, title, kw]) => ({ id: 'cmd:' + cmd, kind: 'cmd', cmd, title, sub: 'Komut', key: fold(title), kw: fold(kw) }));

const compact = s => s.replace(/[^a-z0-9]/g, '');

function score(q, it) {
  const n = it.key;
  if (n === q) return 1000;
  const nc = compact(n), qc = compact(q);
  if (qc && nc === qc) return 950;                                   // "wifi" -> "Wi-Fi"
  if (n.startsWith(q)) return 800 - Math.min(n.length, 100);
  if (qc && nc.startsWith(qc)) return 780 - Math.min(n.length, 100);
  const words = n.split(/[\s\-_.()]+/).filter(Boolean);
  if (words.some(w => w.startsWith(q))) return 600 - Math.min(n.length, 100);
  if (q.length >= 2 && words.map(w => w[0]).join('').startsWith(q)) return 550; // "vsc" -> Visual Studio Code
  const i = n.indexOf(q);
  if (i >= 0) return 400 - i;
  if (it.kw && it.kw.split(' ').some(w => w.startsWith(q))) return 350;
  return fuzzy(q, n) ? 100 : 0;
}

// Harfler sırayla ve birbirine yakın geçiyorsa (yazım hatalarına tolerans: "spotfy" -> Spotify)
function fuzzy(q, n) {
  if (q.length < 4) return false;
  let j = 0, start = -1, end = -1;
  for (let i = 0; i < n.length && j < q.length; i++) {
    if (n[i] === q[j]) { if (start < 0) start = i; end = i; j++; }
  }
  return j === q.length && end - start + 1 <= q.length + 3;
}

// ---------- Hesap makinesi (eval kullanmadan) ----------
function calc(input) {
  const s = String(input).replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!/^[\d.+\-*/()%^]+$/.test(s) || !/\d/.test(s) || !/[+\-*/%^]/.test(s.replace(/^-/, ''))) return null;
  let i = 0;
  const peek = () => s[i];
  const num = () => {
    const m = /^\d*\.?\d+(?:e[+-]?\d+)?|^\d+\./i.exec(s.slice(i));
    if (!m) throw 0;
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const primary = () => {
    if (peek() === '(') { i++; const v = expr(); if (s[i++] !== ')') throw 0; return v; }
    return num();
  };
  const unary = () => { if (peek() === '-') { i++; return -unary(); } if (peek() === '+') { i++; return unary(); } return primary(); };
  const power = () => { const b = unary(); if (peek() === '^') { i++; return Math.pow(b, power()); } return b; };
  const term = () => {
    let v = power();
    while ('*/%'.includes(peek()) && peek()) { const op = s[i++]; const r = power(); v = op === '*' ? v * r : op === '/' ? v / r : v % r; }
    return v;
  };
  function expr() {
    let v = term();
    while (peek() === '+' || peek() === '-') { const op = s[i++]; const r = term(); v = op === '+' ? v + r : v - r; }
    return v;
  }
  try {
    const v = expr();
    if (i !== s.length || !Number.isFinite(v)) return null;
    return Math.round(v * 1e10) / 1e10;
  } catch { return null; }
}

function warm() {
  scanApps();
  scanUwp();
  setTimeout(scanFiles, 3000);
}

/** usage: { id: kullanım sayısı } — sık açılan önce gelir */
function query(raw, usage = {}, recent = []) {
  const q = fold(raw).trim();
  if (Date.now() - appsAt > 10 * 60 * 1000) { scanApps(); scanUwp(); }
  if (Date.now() - filesAt > 60 * 1000) scanFiles();
  const out = [];

  const c = calc(raw);
  if (c != null) out.push({ id: 'calc', kind: 'calc', title: c.toLocaleString('tr-TR', { maximumFractionDigits: 10 }), sub: `${raw.trim()} = · Enter ile kopyala`, value: String(c) });

  if (!q) {
    // Boşken: en çok kullanılanlar
    const all = [...apps, ...uwp, ...SETTINGS, ...COMMANDS];
    return all.filter(a => usage[a.id]).sort((a, b) => usage[b.id] - usage[a.id]).slice(0, 8);
  }

  const recentItems = recent.map(r => ({ id: 'file:' + r.path, kind: r.dir ? 'folder' : 'file', title: r.name, path: r.path, key: fold(r.name), recent: true }));
  const pools = [[apps, 1], [uwp, 1], [SETTINGS, 0.9], [COMMANDS, 0.9], [recentItems, 0.85], [files, 0.75]];
  const seen = new Set();
  const scored = [];
  for (const [pool, w] of pools) {
    for (const it of pool) {
      if (seen.has(it.id)) continue;
      const s = score(q, it);
      if (!s) continue;
      seen.add(it.id);
      scored.push({ it, s: s * w + Math.min(usage[it.id] || 0, 20) * 25 + (it.recent ? 40 : 0) });
    }
  }
  scored.sort((a, b) => b.s - a.s);
  // Güçlü eşleşme yeterliyse bulanık olanlarla listeyi kirletme
  const strong = scored.filter(x => x.s >= 150);
  const final = strong.length >= 3 ? strong : scored;
  for (const { it } of final.slice(0, 9)) {
    const sub = it.sub || (it.kind === 'app' || it.kind === 'uwp' ? 'Uygulama' : path.dirname(it.path));
    out.push({ ...it, sub });
  }
  out.push({ id: 'web:' + raw, kind: 'web', title: `“${raw.trim()}” için web'de ara`, sub: 'Google', q: raw.trim() });
  return out;
}

module.exports = { warm, query, calc };
