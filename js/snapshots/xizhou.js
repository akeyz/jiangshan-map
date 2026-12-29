/**
 * Historical Atlas Boot Seed (Lossless Topology-Deduplicated & Lazy VLQ-Decoded)
 */
(function () {
  'use strict';
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';
  const R = new Uint8Array(128);
  for (let i = 0; i < 64; i++) R[A.charCodeAt(i)] = i;
  const D = {"r":["wlVwyGsCmJA8LxD0FrNvIlGrLsB3CsThE","60Vu2GJ8BzMoPA7LuC-KwK4F","6gWqxGnB+LhL9EK7BuHrHyEoC","kpW83GjHkHtC3BoB9LsBOsF6DyBqC","+tXyzHzBgCtBKnXvK4WtRiGsIvCoR","sqX+5G3WuRpBFCpGkGlLqNtKmD8CsB6H","kgX6iI7LZnYvIpBvC+I5G2O-EqBGoXwK3K+M","qkVmtHyDzF0MnPiL+EuC4B0BmR9I6G1TtF1CrE","giWg-GkHjH0CW0GqMBqG1OgFzBlR","6lXovGpNuK3MjB6V3QoEuH","yhX6nG5V4QzCVxBpCmS7Q2BlByF0CS2B","45W2kGlS8QrF5DyXhN","w4W25GjGmLzGpM4MkB"],"f":[{"title":"周","role":"main","tint":"#9b5d45","anchor":[110.8,34.5],"shape":{"_m":[[0],[1],[2],[3]]}},{"title":"齐","role":"rival","tint":"#4d7b60","anchor":[118.4,36.85],"shape":{"_m":[[4]]}},{"title":"鲁","role":"rival","tint":"#5b7fa6","anchor":[117,35.65],"shape":{"_m":[[5]]}},{"title":"燕","role":"rival","tint":"#6c8c74","anchor":[116.4,39.75],"shape":{"_m":[[6]]}},{"title":"晋","role":"rival","tint":"#a8664a","anchor":[111.6,35.75],"shape":{"_m":[[7]]}},{"title":"卫","role":"rival","tint":"#8a7f5c","anchor":[114.35,35.6],"shape":{"_m":[[8]]}},{"title":"宋","role":"rival","tint":"#b57d45","anchor":[115.65,34.4],"shape":{"_m":[[9]]}},{"title":"陈","role":"rival","tint":"#7f9474","anchor":[114.88,33.75],"shape":{"_m":[[10]]}},{"title":"蔡","role":"rival","tint":"#6d8b88","anchor":[114.25,33.25],"shape":{"_m":[[11]]}},{"title":"曹","role":"rival","tint":"#9e8b6e","anchor":[115.55,35.05],"shape":{"_m":[[12]]}}],"d":{"s_xizhou_a":{"caption":"西周主要封国与王畿方位示意（镐京、成周两大王畿）","note":"本图色块由都城与封国治所种子位置计算势力范围（Voronoi 示意分配），只用于理解周王畿与齐鲁燕晋宋等诸侯国的相对位置，不是历史疆界。秦邑仅为附庸小点，平王东迁后秦始列为诸侯。","polities":[0,1,2,3,4,5,6,7,8,9],"prefectures":[],"regions":[]},"s_xizhou_b":{"caption":"西周晚期（前841国人暴动后—前771犬戎灭周）","note":"前841年国人暴动后周厉王出奔、共和行政，王室威信衰落；前771年犬戎攻破镐京杀幽王，西周灭亡。封国色块沿用主要封国相对位置示意，非逐年实测边界。","polities":[0,1,2,3,4,5,6,7,8,9],"prefectures":[],"regions":[]}}};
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
