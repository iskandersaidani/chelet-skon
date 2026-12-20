"use strict";
// Test du générateur QR hors ligne : structure, information de format,
// extraction indépendante des données (démasquage + zigzag inverse),
// syndromes Reed-Solomon nuls, texte retrouvé.
const assert = require("assert");
const QR = require("../assets/qr.js");

// GF(256) pour vérifier les syndromes.
const EXP = [], LOG = [];
{ let x = 1;
  for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i;
    x <<= 1; if (x & 0x100) x ^= 0x11D; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; }
const mul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;

const SPECS = {1:{total:26,ec:10,blocks:1,align:[]},
               2:{total:44,ec:16,blocks:1,align:[6,18]},
               3:{total:70,ec:26,blocks:1,align:[6,22]},
               4:{total:100,ec:18,blocks:2,align:[6,26]},
               5:{total:134,ec:24,blocks:2,align:[6,30]},
               6:{total:172,ec:16,blocks:4,align:[6,34]}};

function isFunctionModule(size, align, x, y) {
  if (x === 6 || y === 6) return true;                    // synchronisation
  if (x <= 8 && y <= 8) return true;                      // coin haut-gauche + format
  if (x >= size - 8 && y <= 8) return true;               // coin haut-droit + format
  if (x <= 8 && y >= size - 8) return true;               // coin bas-gauche + format
  for (const ax of align) for (const ay of align) {
    const corner = (ax === align[0] && ay === align[0]) ||
                   (ax === align[0] && ay === align[align.length-1]) ||
                   (ax === align[align.length-1] && ay === align[0]);
    if (!corner && Math.abs(x-ax) <= 2 && Math.abs(y-ay) <= 2) return true;
  }
  return false;
}

function extract(text) {
  const {version, size, modules} = QR.encode(text);
  const spec = SPECS[version];
  // Motifs de repérage : centres noirs, anneaux blancs.
  for (const [cx, cy] of [[3,3],[size-4,3],[3,size-4]]) {
    assert.strictEqual(modules[cy][cx], true, "centre de repérage");
    assert.strictEqual(modules[cy-2][cx], false, "anneau blanc");
    assert.strictEqual(modules[cy-3][cx], true, "bord noir");
  }
  // Synchronisation alternée.
  for (let i = 8; i < size - 8; i++) {
    assert.strictEqual(modules[6][i], i % 2 === 0, "timing horizontal");
    assert.strictEqual(modules[i][6], i % 2 === 0, "timing vertical");
  }
  // Module sombre.
  assert.strictEqual(modules[size-8][8], true, "module sombre");
  // Information de format : relire les 15 bits, vérifier BCH + niveau M + masque 0.
  let fmt = 0;
  const bit = i => { // positions normalisées de la première copie
    if (i <= 5) return modules[i][8];
    if (i === 6) return modules[7][8];
    if (i === 7) return modules[8][8];
    if (i === 8) return modules[8][7];
    return modules[8][14-i];
  };
  for (let i = 0; i < 15; i++) if (bit(i)) fmt |= (1 << i);
  const unmasked = fmt ^ 0x5412;
  assert.strictEqual(unmasked >>> 10, 0, "niveau M (00) + masque 0 (000)");
  let rem = unmasked >>> 10;
  for (let k = 0; k < 10; k++) rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
  assert.strictEqual(unmasked & 0x3FF, rem, "BCH du format");
  // Extraction des bits de données : zigzag inverse + démasquage masque 0.
  const bits = [];
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!isFunctionModule(size, spec.align, x, y)) {
          let b = modules[y][x] ? 1 : 0;
          if ((x + y) % 2 === 0) b ^= 1;
          bits.push(b);
        }
      }
    }
  }
  const codewords = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i+j];
    codewords.push(v);
  }
  assert.strictEqual(codewords.length, spec.total, "nombre de codewords");
  // Désentrelacement.
  const dataCw = spec.total - spec.ec * spec.blocks;
  const perBlock = dataCw / spec.blocks;
  const blocks = [], eccs = [];
  for (let b = 0; b < spec.blocks; b++) { blocks.push([]); eccs.push([]); }
  let idx = 0;
  for (let i = 0; i < perBlock; i++)
    for (let b = 0; b < spec.blocks; b++) blocks[b].push(codewords[idx++]);
  for (let i = 0; i < spec.ec; i++)
    for (let b = 0; b < spec.blocks; b++) eccs[b].push(codewords[idx++]);
  // Syndromes nuls : le polynôme données+correction s'annule en alpha^i.
  for (let b = 0; b < spec.blocks; b++) {
    const poly = blocks[b].concat(eccs[b]);
    for (let i = 0; i < spec.ec; i++) {
      let acc = 0;
      for (const c of poly) acc = mul(acc, EXP[i]) ^ c;
      assert.strictEqual(acc, 0, `syndrome bloc ${b} racine ${i}`);
    }
  }
  // Texte retrouvé : mode octet, longueur, octets UTF-8.
  const data = [].concat(...blocks);
  const dbits = [];
  data.forEach(cw => { for (let i = 7; i >= 0; i--) dbits.push((cw >>> i) & 1); });
  const take = n => { let v = 0; for (let i = 0; i < n; i++) v = (v << 1) | dbits.shift(); return v; };
  assert.strictEqual(take(4), 0x4, "mode octet");
  const len = take(8);
  const bytes = [];
  for (let i = 0; i < len; i++) bytes.push(take(8));
  const decoded = decodeURIComponent(bytes.map(b =>
    "%" + b.toString(16).padStart(2, "0")).join(""));
  assert.strictEqual(decoded, text, "texte QR retrouvé");
  return version;
}

assert.strictEqual(extract("http://192.168.43.1:8765"), 2);
assert.strictEqual(extract("http://192.168.100.1:8765"), 2);
extract("Chelet Skon");
extract("http://10.0.0.1:8765/chelet-skon-soiree-avec-les-amis");
assert.throws(() => QR.encode("x".repeat(200)), /trop long/);
console.log("OK QR : structure, format, Reed-Solomon, texte retrouvé");
console.log("TOUS LES TESTS QR PASSENT");
