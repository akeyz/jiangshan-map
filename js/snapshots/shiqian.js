/**
 * Historical Atlas Boot Seed (Lossless Topology-Deduplicated & Lazy VLQ-Decoded)
 */
(function () {
  'use strict';
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';
  const R = new Uint8Array(128);
  for (let i = 0; i < 64; i++) R[A.charCodeAt(i)] = i;
  const D = {"r":["qjWu3GFyBhBwB5BwBvCuBhDmBtDgB1DW3DMzDAnDJ5CVlCdrBlBTrBGxBiBvB6BvBwCtBiDlBuDf2DV4DL0DAoDK6CWmCesBmBUsB","4nXm+GbiCvB2B9BqBnCYvCGvCLpCbhCtBzB5BfjCNlCIlCchCwB1B+BpBoCXwCFwCMsCcgCuB0B6BgBkCOmCHmC","01XkgGCsBPuBfqBtBmB1Be9BShCI9BD3BPtBZhBhBPpBBrBQtBgBpBuBlB2Bd+BRiCH+BE4BQuBaiBiBQqB","m0XmrIlBuBjCc7CKrDLxDfpDxB7C7BhChCfhCA5BmBtBkCb8CJsDMyDgBqDyB8C8BiCiCgBiCA6B","sqWwgGP0BvBwBrCmB9CYpDIpDH9CXrClBvBvBPzBQzBwBvBsClB+CXqDHqDI+CYsCmBwBwBQ0B"],"f":[{"title":"仰韶文化分布区","role":"rival","tint":"#c9834b","anchor":[110.7,35],"shape":{"_m":[[0]]}},{"title":"大汶口文化分布区","role":"rival","tint":"#8d7b55","anchor":[117.5,35.3],"shape":{"_m":[[1]]}},{"title":"良渚文化分布区","role":"rival","tint":"#6f9278","anchor":[120.1,31.05],"shape":{"_m":[[2]]}},{"title":"辽西红山文化","role":"neighbor","tint":"#7c8c78","anchor":[119.4,42],"shape":{"_m":[[3]]}},{"title":"江汉屈家岭文化","role":"neighbor","tint":"#7c8c78","anchor":[112.6,30.8],"shape":{"_m":[[4]]}}],"d":{"s_shiqian_a":{"caption":"史前遗址与主要新石器考古文化分布（示意）","note":"考古文化分布圈只表示主要遗址与遗存的集中区域，边缘渐变的范围不等于政治疆界。元谋人、蓝田人、郧县人、北京人与山顶洞人等旧石器时代遗址见地图点位。坐标与年代均取约数。","polities":[0,1,2,3,4],"prefectures":[],"regions":[]}}};
  const rc = new Array(D.r.length);
  function ring(idx) {
    let r = rc[idx];
    if (r) return r;
    const s = D.r[idx];
    r = [];
    let i = 0, n = s.length, x = 0, y = 0;
    while (i < n) {
      let b, sh = 0, v = 0;
      do { b = R[s.charCodeAt(i++)]; v |= (b & 31) << sh; sh += 5; } while (b >= 32);
      x += (v & 1) ? ~(v >>> 1) : (v >>> 1);
      sh = 0; v = 0;
      do { b = R[s.charCodeAt(i++)]; v |= (b & 31) << sh; sh += 5; } while (b >= 32);
      y += (v & 1) ? ~(v >>> 1) : (v >>> 1);
      r.push([x / 100, y / 100]);
    }
    return (rc[idx] = r);
  }
  const fc = new Array(D.f.length);
  function feat(idx) {
    let f = fc[idx];
    if (f) return f;
    const raw = D.f[idx];
    const sh = raw.shape;
    if (sh) {
      if (sh._p) {
        const ids = sh._p;
        raw.shape = { type: 'Polygon' };
        Object.defineProperty(raw.shape, 'coordinates', {
          enumerable: true,
          configurable: true,
          get() {
            const v = ids.map(ring);
            Object.defineProperty(this, 'coordinates', { value: v, writable: true, enumerable: true, configurable: true });
            return v;
          }
        });
      } else if (sh._m) {
        const ids = sh._m;
        raw.shape = { type: 'MultiPolygon' };
        Object.defineProperty(raw.shape, 'coordinates', {
          enumerable: true,
          configurable: true,
          get() {
            const v = ids.map((p) => p.map(ring));
            Object.defineProperty(this, 'coordinates', { value: v, writable: true, enumerable: true, configurable: true });
            return v;
          }
        });
      }
    }
    return (fc[idx] = raw);
  }
  const out = window.ATLAS_SNAPSHOTS || {};
  for (const [k, s] of Object.entries(D.d)) {
    if (out[k]) continue;
    if (Array.isArray(s)) {
      out[k] = s.map(feat);
    } else if (s && typeof s === 'object') {
      const sc = {};
      for (const [sk, sv] of Object.entries(s)) {
        sc[sk] = (sk === 'polities' || sk === 'prefectures' || sk === 'regions') && Array.isArray(sv) ? sv.map(feat) : sv;
      }
      out[k] = sc;
    }
  }
  window.ATLAS_SNAPSHOTS = out;
})();
