"use strict";
/*
 * Chelet Skon — générateur de QR code hors ligne, écrit pour le jeu.
 * Mode octet (UTF-8), correction d'erreur niveau M, versions 1 à 6
 * (l'adresse du point d'accès, ex. http://192.168.43.1:8765, tient
 * largement). Aucun service externe : tout est calculé sur l'appareil.
 * Retourne une matrice de modules (true = noir), sans zone de silence.
 */
(function (global) {
  // version -> {total: codewords totaux, ec: codewords de correction par
  // bloc, blocks: nombre de blocs, align: centres des motifs d'alignement,
  // rem: bits de reste}. Niveau M. Pour ces versions, les blocs de données
  // ont tous la même taille.
  var VERSIONS = [null,
    { total: 26,  ec: 10, blocks: 1, align: [],       rem: 0 },
    { total: 44,  ec: 16, blocks: 1, align: [6, 18],  rem: 7 },
    { total: 70,  ec: 26, blocks: 1, align: [6, 22],  rem: 7 },
    { total: 100, ec: 18, blocks: 2, align: [6, 26],  rem: 7 },
    { total: 134, ec: 24, blocks: 2, align: [6, 30],  rem: 7 },
    { total: 172, ec: 16, blocks: 4, align: [6, 34],  rem: 7 }
  ];

  // Corps de Galois GF(256), polynôme primitif 0x11D, générateur 2.
  var EXP = new Array(512), LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x; LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();
  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]];
  }
  // Polynôme générateur Reed-Solomon de degré deg.
  function rsGenerator(deg) {
    var poly = [1];
    for (var i = 0; i < deg; i++) {
      var next = new Array(poly.length + 1).fill(0);
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= gfMul(poly[j], EXP[i]);
        next[j + 1] ^= poly[j];
      }
      poly = next;
    }
    return poly; // coefficients, plus haut degré en dernier
  }
  function rsRemainder(data, gen) {
    var deg = gen.length - 1;
    var res = new Array(deg).fill(0);
    data.forEach(function (b) {
      var factor = b ^ res.shift();
      res.push(0);
      for (var i = 0; i < deg; i++) res[i] ^= gfMul(gen[deg - 1 - i], factor);
    });
    return res;
  }

  function utf8Bytes(text) {
    var out = [];
    var encoded = unescape(encodeURIComponent(text));
    for (var i = 0; i < encoded.length; i++) out.push(encoded.charCodeAt(i) & 0xFF);
    return out;
  }

  function dataCodewords(bytes, version) {
    var spec = VERSIONS[version];
    var dataCw = spec.total - spec.ec * spec.blocks;
    var bits = [];
    function push(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    }
    push(0x4, 4);            // mode octet
    push(bytes.length, 8);   // longueur (versions 1 à 9)
    bytes.forEach(function (b) { push(b, 8); });
    var cap = dataCw * 8;
    push(0, Math.min(4, cap - bits.length)); // terminateur
    while (bits.length % 8) bits.push(0);
    var pads = [0xEC, 0x11], pi = 0;
    while (bits.length < cap) { push(pads[pi % 2], 8); pi++; }
    var cw = [];
    for (var i = 0; i < bits.length; i += 8) {
      var v = 0;
      for (var j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      cw.push(v);
    }
    return cw;
  }

  function finalCodewords(bytes, version) {
    var spec = VERSIONS[version];
    var data = dataCodewords(bytes, version);
    var perBlock = data.length / spec.blocks;
    var gen = rsGenerator(spec.ec);
    var blocks = [], eccs = [];
    for (var b = 0; b < spec.blocks; b++) {
      var block = data.slice(b * perBlock, (b + 1) * perBlock);
      blocks.push(block);
      eccs.push(rsRemainder(block, gen));
    }
    var out = [];
    for (var i = 0; i < perBlock; i++)
      for (var b2 = 0; b2 < spec.blocks; b2++) out.push(blocks[b2][i]);
    for (var j = 0; j < spec.ec; j++)
      for (var b3 = 0; b3 < spec.blocks; b3++) out.push(eccs[b3][j]);
    return out;
  }

  function encode(text) {
    var bytes = utf8Bytes(String(text));
    var version = 0;
    for (var v = 1; v < VERSIONS.length; v++) {
      var spec = VERSIONS[v];
      var dataCw = spec.total - spec.ec * spec.blocks;
      if (4 + 8 + bytes.length * 8 <= dataCw * 8) { version = v; break; }
    }
    if (!version) throw new Error("Texte trop long pour le QR code");
    var spec2 = VERSIONS[version];
    var size = 17 + 4 * version;
    var modules = [], isFunc = [];
    for (var y = 0; y < size; y++) {
      modules.push(new Array(size).fill(false));
      isFunc.push(new Array(size).fill(false));
    }
    function setFunc(x, y2, dark) {
      if (x >= 0 && x < size && y2 >= 0 && y2 < size) {
        modules[y2][x] = !!dark;
        isFunc[y2][x] = true;
      }
    }
    // Motifs de repérage (coins) + séparateurs.
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var dist = Math.max(Math.abs(dx), Math.abs(dy));
          setFunc(cx + dx, cy + dy, dist !== 2 && dist !== 4);
        }
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    // Motifs d'alignement.
    var align = spec2.align;
    for (var ai = 0; ai < align.length; ai++) {
      for (var aj = 0; aj < align.length; aj++) {
        var ax = align[ai], ay = align[aj];
        if ((ax === align[0] && ay === align[0]) ||
            (ax === align[0] && ay === align[align.length - 1]) ||
            (ax === align[align.length - 1] && ay === align[0])) continue;
        for (var dy2 = -2; dy2 <= 2; dy2++)
          for (var dx2 = -2; dx2 <= 2; dx2++)
            setFunc(ax + dx2, ay + dy2,
              Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
      }
    }
    // Lignes de synchronisation.
    for (var i = 0; i < size; i++) {
      if (!isFunc[6][i]) setFunc(i, 6, i % 2 === 0);
      if (!isFunc[i][6]) setFunc(6, i, i % 2 === 0);
    }
    // Réserver les zones d'information de format + module sombre.
    for (var f = 0; f < 9; f++) {
      if (!isFunc[f][8]) setFunc(8, f, false);
      if (!isFunc[8][f]) setFunc(f, 8, false);
    }
    for (var f2 = 0; f2 < 8; f2++) {
      setFunc(size - 1 - f2, 8, false);
      setFunc(8, size - 1 - f2, false);
    }
    setFunc(8, size - 8, true); // module sombre

    // Données : zigzag depuis le coin bas-droit, masque 0.
    var codewords = finalCodewords(bytes, version);
    var bits = [];
    codewords.forEach(function (cw) {
      for (var b = 7; b >= 0; b--) bits.push((cw >>> b) & 1);
    });
    for (var r = 0; r < spec2.rem; r++) bits.push(0);
    var bitIdx = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          var x = right - j;
          var upward = ((right + 1) & 2) === 0;
          var y3 = upward ? size - 1 - vert : vert;
          if (!isFunc[y3][x] && bitIdx < bits.length) {
            var bit = bits[bitIdx++];
            if ((x + y3) % 2 === 0) bit ^= 1; // masque 0
            modules[y3][x] = bit === 1;
          }
        }
      }
    }
    // Information de format : niveau M (00), masque 0 (000).
    var formatData = 0; // (00 << 3) | 0
    var rem = formatData;
    for (var k = 0; k < 10; k++) rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
    var formatBits = ((formatData << 10) | rem) ^ 0x5412;
    function fbit(i2) { return ((formatBits >>> i2) & 1) === 1; }
    for (var a = 0; a <= 5; a++) setFunc(8, a, fbit(a));
    setFunc(8, 7, fbit(6));
    setFunc(8, 8, fbit(7));
    setFunc(7, 8, fbit(8));
    for (var b4 = 9; b4 < 15; b4++) setFunc(14 - b4, 8, fbit(b4));
    for (var c = 0; c < 8; c++) setFunc(size - 1 - c, 8, fbit(c));
    for (var d = 8; d < 15; d++) setFunc(8, size - 15 + d, fbit(d));
    setFunc(8, size - 8, true);

    return { version: version, size: size, modules: modules };
  }

  var api = { encode: encode };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.CheletQR = api;
})(typeof window !== "undefined" ? window : globalThis);
