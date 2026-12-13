(function (global) {
  'use strict';

  // --- 1. Code-39 1D Vector Barcode ---
  var CODE39_MAP = {
    '*': 'nwnnwnwnn',
    '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw',
    '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn',
    'A': 'wnnnnwnnw', 'B': 'nnwnnwnnw', 'C': 'wnwnnwnnn', 'D': 'nnnnwwnnw', 'E': 'wnnnwwnnn',
    'F': 'nnwnwwnnn', 'G': 'nnnnnwwnw', 'H': 'wnnnnwwnn', 'I': 'nnwnnwwnn', 'J': 'nnnnwwwnn',
    'K': 'wnnnnnnww', 'L': 'nnwnnnnww', 'M': 'wnwnnnnwn', 'N': 'nnnnwnnww', 'O': 'wnnnwnnwn',
    'P': 'nnwnwnnwn', 'Q': 'nnnnnnwww', 'R': 'wnnnnnwwn', 'S': 'nnwnnnwwn', 'T': 'nnnnwnwwn',
    'U': 'wwnnnnnnw', 'V': 'nwwnnnnnw', 'W': 'wwwnnnnnn', 'X': 'nwnnwnnnw', 'Y': 'wwnnwnnnn',
    'Z': 'nwwnwnnnn', '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '/': 'nwnwnwnnn'
  };

  function renderCode39Svg(rawValue, height) {
    height = height || 32;
    var clean = String(rawValue || '').toUpperCase().replace(/[^0-9A-Z\-./ ]/g, '');
    var full = '*' + clean + '*';
    var narrow = 1.4, wide = 3.4, gap = 1.6, x = 2;
    var rects = [];
    for (var c = 0; c < full.length; c++) {
      var pat = CODE39_MAP[full[c]] || CODE39_MAP['-'];
      for (var i = 0; i < pat.length; i++) {
        var w = pat[i] === 'w' ? wide : narrow;
        if (i % 2 === 0) {
          rects.push('<rect x="' + x.toFixed(1) + '" y="0" width="' + w.toFixed(1) + '" height="' + height + '" fill="#111111"/>');
        }
        x += w;
      }
      x += gap;
    }
    var totalW = Math.ceil(x + 2);
    return '<svg viewBox="0 0 ' + totalW + ' ' + height + '" width="100%" height="' + height + '" preserveAspectRatio="xMinYMid meet" role="img" aria-label="Barcode ' + clean + '">' + rects.join('') + '</svg>';
  }

  // --- 2. Pure-JS Standard QR Code (Byte Mode, Level L, Versions 1..6) ---
  var GF_EXP = new Array(512);
  var GF_LOG = new Array(256);
  (function initGF() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255];
  })();

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(ecLen) {
    var poly = [1];
    for (var i = 0; i < ecLen; i++) {
      var next = new Array(poly.length + 1).fill(0);
      var factor = GF_EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    var gen = rsGeneratorPoly(ecLen);
    var res = data.concat(new Array(ecLen).fill(0));
    for (var i = 0; i < data.length; i++) {
      var coef = res[i];
      if (coef !== 0) {
        for (var j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Version table for EC Level L (single block versions 1..5, 2 blocks for v6)
  var QR_VERSIONS = [
    null,
    { size: 21, dataBytes: 19, ecBytes: 7, blocks: 1, align: [] },
    { size: 25, dataBytes: 34, ecBytes: 10, blocks: 1, align: [6, 18] },
    { size: 29, dataBytes: 55, ecBytes: 15, blocks: 1, align: [6, 22] },
    { size: 33, dataBytes: 80, ecBytes: 20, blocks: 1, align: [6, 26] },
    { size: 37, dataBytes: 108, ecBytes: 26, blocks: 1, align: [6, 30] },
    { size: 41, dataBytes: 136, ecBytes: 18, blocks: 2, align: [6, 34] }
  ];

  function toUtf8Bytes(str) {
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return bytes;
  }

  function buildQrMatrix(text) {
    var bytes = toUtf8Bytes(String(text || ''));
    var ver = 1;
    for (var v = 1; v <= 6; v++) {
      if (bytes.length + 2 <= QR_VERSIONS[v].dataBytes) { ver = v; break; }
      ver = 6;
    }
    var spec = QR_VERSIONS[ver];
    if (bytes.length > spec.dataBytes - 2) bytes = bytes.slice(0, spec.dataBytes - 2);

    // Bit buffer: Mode 0100 (Byte), 8-bit length, data, terminator, padding
    var bits = [];
    function pushBits(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    }
    pushBits(4, 4);
    pushBits(bytes.length, 8);
    for (var b = 0; b < bytes.length; b++) pushBits(bytes[b], 8);
    var capBits = spec.dataBytes * 8;
    for (var t = 0; t < 4 && bits.length < capBits; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    var padBytes = [0xec, 0x11];
    var pIdx = 0;
    while (bits.length < capBits) {
      pushBits(padBytes[pIdx % 2], 8);
      pIdx++;
    }

    var dataCodewords = [];
    for (var k = 0; k < bits.length; k += 8) {
      var val = 0;
      for (var m = 0; m < 8; m++) val = (val << 1) | bits[k + m];
      dataCodewords.push(val);
    }

    var finalCodewords = [];
    if (spec.blocks === 1) {
      finalCodewords = dataCodewords.concat(rsEncode(dataCodewords, spec.ecBytes));
    } else {
      var half = spec.dataBytes / 2;
      var b1 = dataCodewords.slice(0, half);
      var b2 = dataCodewords.slice(half);
      var e1 = rsEncode(b1, spec.ecBytes);
      var e2 = rsEncode(b2, spec.ecBytes);
      for (var i = 0; i < half; i++) finalCodewords.push(b1[i], b2[i]);
      for (var j = 0; j < spec.ecBytes; j++) finalCodewords.push(e1[j], e2[j]);
    }

    var n = spec.size;
    var mat = [];
    var isFunc = [];
    for (var r = 0; r < n; r++) {
      mat.push(new Array(n).fill(0));
      isFunc.push(new Array(n).fill(false));
    }

    function setFunc(row, col, dark) {
      if (row >= 0 && row < n && col >= 0 && col < n) {
        mat[row][col] = dark ? 1 : 0;
        isFunc[row][col] = true;
      }
    }

    function drawFinder(r0, c0) {
      for (var dr = -1; dr <= 7; dr++) {
        for (var dc = -1; dc <= 7; dc++) {
          var r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= n || c < 0 || c >= n) continue;
          var inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          var border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          var center = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (border || center));
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    // Alignment pattern
    if (spec.align.length >= 2) {
      var ap = spec.align[1];
      for (var dr = -2; dr <= 2; dr++) {
        for (var dc = -2; dc <= 2; dc++) {
          var dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(ap + dr, ap + dc, dark);
        }
      }
    }

    // Timing patterns
    for (var i = 8; i < n - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Reserve format info & dark module
    for (var fi = 0; fi < 9; fi++) {
      if (fi !== 6) { setFunc(8, fi, false); setFunc(fi, 8, false); }
    }
    for (var fj = n - 8; fj < n; fj++) {
      setFunc(8, fj, false);
      setFunc(fj, 8, false);
    }
    setFunc(n - 8, 8, true);

    // Place data bits with mask 0 ((row + col) % 2 === 0)
    var bitIdx = 0;
    var totalBits = finalCodewords.length * 8;
    var up = true;
    for (var col = n - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (var step = 0; step < n; step++) {
        var row = up ? (n - 1 - step) : step;
        for (var dx = 0; dx < 2; dx++) {
          var cc = col - dx;
          if (!isFunc[row][cc]) {
            var bit = 0;
            if (bitIdx < totalBits) {
              bit = (finalCodewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            if ((row + cc) % 2 === 0) bit ^= 1;
            mat[row][cc] = bit;
          }
        }
      }
      up = !up;
    }

    // Format string for EC Level L (01) + Mask 0 (000) => 111011111000100 (0x77C4)
    var fmt = 0x77c4;
    for (var i = 0; i <= 5; i++) setFunc(8, i, (fmt >> (14 - i)) & 1);
    setFunc(8, 7, (fmt >> 8) & 1);
    setFunc(8, 8, (fmt >> 7) & 1);
    setFunc(7, 8, (fmt >> 6) & 1);
    for (var i = 0; i <= 5; i++) setFunc(5 - i, 8, (fmt >> (5 - i)) & 1);

    for (var i = 0; i < 8; i++) setFunc(8, n - 1 - i, (fmt >> i) & 1);
    for (var i = 0; i < 7; i++) setFunc(n - 7 + i, 8, (fmt >> (14 - i)) & 1);

    return mat;
  }

  function renderQrSvg(text, size) {
    size = size || 140;
    var mat = buildQrMatrix(text);
    var n = mat.length;
    var margin = 2;
    var full = n + margin * 2;
    var paths = [];
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (mat[r][c]) {
          paths.push('M' + (c + margin) + ',' + (r + margin) + 'h1v1h-1z');
        }
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + full + ' ' + full + '" width="' + size + '" height="' + size + '" shape-rendering="crispEdges"><rect width="' + full + '" height="' + full + '" fill="#ffffff"/><path d="' + paths.join('') + '" fill="#111111"/></svg>';
  }

  // --- 3. Deterministic Digital Signature Fingerprint (works offline on file://) ---
  function computeSignatureDigest(letterNumber, nik, token, signer, approvedAt) {
    var raw = [letterNumber || '', nik || '', token || '', signer || '', approvedAt || ''].join('|');
    var h1 = 0x811c9dc5 >>> 0;
    var h2 = 0x01000193 >>> 0;
    for (var i = 0; i < raw.length; i++) {
      var ch = raw.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (ch + i * 31) & 0xff;
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    var hex1 = ('00000000' + h1.toString(16)).slice(-8).toUpperCase();
    var hex2 = ('00000000' + h2.toString(16)).slice(-8).toUpperCase();
    return 'TTE-SB-' + hex1 + hex2;
  }

  global.ESuratCodes = {
    renderCode39Svg: renderCode39Svg,
    renderQrSvg: renderQrSvg,
    computeSignatureDigest: computeSignatureDigest
  };
})(window);
