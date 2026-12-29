/**
 * Historical Atlas Boot Seed (Lossless Topology-Deduplicated & Lazy VLQ-Decoded)
 */
(function () {
  'use strict';
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';
  const R = new Uint8Array(128);
  for (let i = 0; i < 64; i++) R[A.charCodeAt(i)] = i;
  const D = {"r":["60V+3GoBgFkD4DgFUsEjDkD3DTrE3D5CzFd1E8BlC4D","uuXy+GfyC-BkC3CwBpDWvDFrDhB7C3BjCpCjB1CB3CgBxCgCjC4CvBqDVwDGsDiB8C4BkCqCkB2CC4C","sqWo6FR4BxByBvCoBjDavDIvDHjDZvCnBxBxBR3BS3ByBxBwCnBkDZwDHwDIkDawCoByByBS4B","06W03GL6BhB0B1BmBhCUjCAhCT1BlBhBzBL5BM5BiBzB2BlBiCTkCAiCU2BmBiB0BM6B"],"f":[{"title":"夏","role":"main","tint":"#a97b45","anchor":[112.3,34.75],"shape":{"_m":[[0]]}},{"title":"东夷诸部","role":"neighbor","tint":"#8b9788","anchor":[118.3,35.3],"shape":{"_m":[[1]]}},{"title":"三苗诸部","role":"neighbor","tint":"#8b9788","anchor":[112.5,29.8],"shape":{"_m":[[2]]}},{"title":"先商部族","role":"neighbor","tint":"#8b9788","anchor":[115.9,34.5],"shape":{"_m":[[3]]}}],"d":{"s_xia_a":{"caption":"夏代核心活动范围与文献所载都邑（示意）","note":"夏朝尚未发现当时的自证文字，疆域与都邑位置依后世文献与考古文化推定。色块仅表示统治中心大致范围，不画边界；阳城、斟鄩等先后都城在图上并列标出以便查阅，并非同时并存。","polities":[0,1,2,3],"prefectures":[],"regions":[]}}};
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
