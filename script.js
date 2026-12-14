const $ = id => document.getElementById(id);

// "#abc", "abc", "AABBCC" -> [r,g,b] or null
function parseHex(s) {
  s = s.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.replace(/./g, c => c + c);
  if (!/^[0-9a-f]{6}$/i.test(s)) return null;
  return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
}
const toHex = rgb => rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

function rgb2hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
function hsl2rgb([h, s, l]) {
  const f = n => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return [f(0), f(8), f(4)];
}

const lerp = (a, b, t) => a + (b - a) * t;
function mix(c1, c2, t, mode) {
  if (mode === 'rgb') return c1.map((v, i) => lerp(v, c2[i], t));
  const a = rgb2hsl(c1), b = rgb2hsl(c2);
  if (a[1] === 0) a[0] = b[0]; // grey has no hue: borrow the other one
  if (b[1] === 0) b[0] = a[0];
  let dh = b[0] - a[0];
  if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; // shortest way around the hue wheel
  return hsl2rgb([(a[0] + dh * t + 360) % 360, lerp(a[1], b[1], t), lerp(a[2], b[2], t)]);
}

// Returns [[char, hex|null], ...]; whitespace is left untagged but still counts toward the gradient.
function gradient(text, c1, c2, mode) {
  const chars = [...text], n = chars.length;
  return chars.map((ch, i) => [ch, /\s/.test(ch) ? null : toHex(mix(c1, c2, n > 1 ? i / (n - 1) : 0, mode))]);
}

function update() {
  const c1 = parseHex($('hex1').value), c2 = parseHex($('hex2').value);
  $('hex1').classList.toggle('bad', !c1);
  $('hex2').classList.toggle('bad', !c2);
  if (!c1 || !c2) return;
  $('pick1').value = '#' + toHex(c1);
  $('pick2').value = '#' + toHex(c2);
  const g = gradient($('text').value, c1, c2, $('mode').value);
  $('out').value = g.map(([ch, hex]) => hex ? `-=${hex}${ch}=-` : ch).join('');
  $('preview').replaceChildren(...g.map(([ch, hex]) => {
    const s = document.createElement('span');
    s.textContent = ch;
    if (hex) s.style.color = '#' + hex;
    return s;
  }));
}

$('pick1').oninput = () => { $('hex1').value = $('pick1').value.slice(1).toUpperCase(); update(); };
$('pick2').oninput = () => { $('hex2').value = $('pick2').value.slice(1).toUpperCase(); update(); };
['text', 'hex1', 'hex2', 'mode'].forEach(id => $(id).addEventListener('input', update));
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('out').value); $('status').textContent = 'Copied!'; }
  catch { $('out').select(); document.execCommand('copy'); $('status').textContent = 'Copied (fallback)'; }
  setTimeout(() => $('status').textContent = '', 1500);
};

// self-check
console.assert(toHex(hsl2rgb(rgb2hsl([18, 200, 77]))) === '12C84D', 'hsl roundtrip');
console.assert(gradient('ab', [255, 255, 255], [0, 0, 0], 'rgb').map(x => x[1]).join() === 'FFFFFF,000000', 'endpoints');
console.assert(toHex(mix([255, 0, 0], [0, 0, 255], 0.5, 'hsl')) === 'FF00FF', 'hsl short path');

update();
