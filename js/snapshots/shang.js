/**
 * Historical Atlas Boot Seed (Lossless Topology-Deduplicated & Lazy VLQ-Decoded)
 */
(function () {
  'use strict';
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';
  const R = new Uint8Array(128);
  for (let i = 0; i < 64; i++) R[A.charCodeAt(i)] = i;
  const D = {"r":["s2V41GkDwH8GgF8LkI0K3DoLjIjDrJvHnGjNvC3NkDzFkDTkD","8vXw0GJqCfkCvB0B9BiBjCMjCL9BhBvBzBfjCJpCKpCgBjCwBzB+BhBkCLkCM+BiBwB0BgBkCKqC","o4V4uHP+BxB2BpCoB7CW-CA7CVpCnBxB1BP9BQ9ByB1BqCnB8CVgDA8CWqCoByB2BQ+B","4yUuhGN0BpBsB-BiBtCSzCAtCR-BhBpBrBNzBOzBqBrBgChBuCR0CAuCSgCiBqBsBO0B","srV82GRyBrBsBjCgBxCQ5CC5CPtCf7BpBlBzBH1BSxBsBrBkCfyCP6CB6CQuCgB8BqBmB0BI2B"],"f":[{"title":"商","role":"main","tint":"#9c6b3b","anchor":[114.3,35.3],"shape":{"_m":[[0]]}},{"title":"东夷方国","role":"neighbor","tint":"#8b9788","anchor":[119.2,34],"shape":{"_m":[[1]]}},{"title":"鬼方","role":"neighbor","tint":"#8b9788","anchor":[110,38.2],"shape":{"_m":[[2]]}},{"title":"古蜀（三星堆）","role":"neighbor","tint":"#8b9788","anchor":[104.2,30.95],"shape":{"_m":[[3]]}},{"title":"周（周原）","role":"rival","tint":"#6c7f5e","anchor":[107.9,34.25],"shape":{"_m":[[4]]}}],"d":{"s_shang_a":{"caption":"商前期（约前1600—约前1300）· 多次迁都的王权核心（示意）","note":"商朝前期屡迁都城（亳、嚣、相、邢、奄等），势力中心在黄河中下游今河南、河北南部与山东西部。盘庚迁殷的具体年份为夏商周断代工程推定的约数。色块为势力大致范围示意。","polities":[0,1,2,3],"prefectures":[],"regions":[]},"s_shang_b":{"caption":"商后期（盘庚迁殷以后）· 殷墟王畿与周边方国（示意）","note":"盘庚迁殷后商朝相对稳定，晚商以殷（今安阳殷墟）为中心。西土的周（周原一带）、西北的鬼方、东方的东夷方国与巴蜀古蜀文明并存。势力范围为示意性近似。","polities":[0,1,2,3,4],"prefectures":[],"regions":[]}}};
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
