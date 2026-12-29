/**
 * Historical Atlas Boot Seed (Lossless Topology-Deduplicated & Lazy VLQ-Decoded)
 */
(function () {
  'use strict';
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';
  const R = new Uint8Array(128);
  for (let i = 0; i < 64; i++) R[A.charCodeAt(i)] = i;
  const D = {"r":["wjWw-GrPrIiIjImFyC8C+LXgC","k0Vk3GsPsIgDiO5LkJ3TrF-BlDgIjUmH7C","guX2zHvB6B7BO3WxKwWzRiGyItCsR","sqX45GvW0RtDLgBjEgHlNqNzKqDkDqByH","+sVg6G-HkUtQzIvHzM2GhK2WyHyC0D","q7VsoGzQ1IKrBqE3HkTjFiM4NlTmJ","4lXivGpN0K1JbvBrBqU9PmEyH","okWw9G7C9LqBA6GoC+CwDlImG","uxW8mHfkE9JyC-ChOY-BmIlGaEwBsB2CiO","yhXwnGpU+PZD9CvDiQnP0BlB8F8CQoB","wpW6zG5GnC8W-MhQoP","u4W25G-GmN1ChO2Jc","g+WwlI-hBlMpBzC6LjJ+JxCuDM4WyKzMyP","gvU0sFgc2RJsB1BqB3Q4E7HrMrB3M","09TiiG4S1I8HsMxDgEhX1H","sqX45GvW0RtDLgBjEgHlNkM1JyE2CoBiH","ykXgwGjM2J1JbvBrB0R5N2FsG","8+W0pGzR6NZD9CvDiQnPyBjB4DmG","urXiyGpCUxE1C1FrG3DlGBFiH1DyWAsBSzO+R","iwXgyF0IyNxWA+NxN","sqX45GvW0RtDLoDvN8QvNyE2CoBiH","ykXgwG7QwNtGhG0R5N2FsG","2zWw9GnDwN9JyC-ChOY-BmIlGaEuGiG"],"f":[{"title":"周","role":"main","tint":"#9b5d45","anchor":[112.45,34.62],"shape":{"_m":[[0]]}},{"title":"晋","role":"main","tint":"#7c5338","anchor":[111.7,36.1],"shape":{"_m":[[1]]}},{"title":"齐","role":"rival","tint":"#4d7b60","anchor":[118.35,36.9],"shape":{"_m":[[2]]}},{"title":"鲁","role":"rival","tint":"#5b7fa6","anchor":[117,35.6],"shape":{"_m":[[3]]}},{"title":"秦","role":"rival","tint":"#3d3934","anchor":[107.4,34.5],"shape":{"_m":[[4]]}},{"title":"楚","role":"main","tint":"#a84436","anchor":[112.2,30.5],"shape":{"_m":[[5]]}},{"title":"宋","role":"rival","tint":"#b57d45","anchor":[115.65,34.42],"shape":{"_m":[[6]]}},{"title":"郑","role":"rival","tint":"#6c6a9c","anchor":[113.65,34.4],"shape":{"_m":[[7]]}},{"title":"卫","role":"rival","tint":"#6f8f5c","anchor":[114.6,35.55],"shape":{"_m":[[8]]}},{"title":"陈","role":"rival","tint":"#7f9474","anchor":[114.88,33.73],"shape":{"_m":[[9]]}},{"title":"蔡","role":"rival","tint":"#6d8b88","anchor":[114.26,33.2],"shape":{"_m":[[10]]}},{"title":"曹","role":"rival","tint":"#9e8b6e","anchor":[115.57,35.07],"shape":{"_m":[[11]]}},{"title":"燕","role":"rival","tint":"#4f6d8a","anchor":[116.35,39.9],"shape":{"_m":[[12]]}},{"title":"巴","role":"neighbor","tint":"#5d7163","anchor":[106.6,29.6],"shape":{"_m":[[13]]}},{"title":"蜀","role":"neighbor","tint":"#7b8b58","anchor":[104.2,30.8],"shape":{"_m":[[14]]}},{"title":"鲁","role":"rival","tint":"#5b7fa6","anchor":[117,35.6],"shape":{"_m":[[15]]}},{"title":"宋","role":"rival","tint":"#b57d45","anchor":[115.65,34.42],"shape":{"_m":[[16]]}},{"title":"陈","role":"rival","tint":"#7f9474","anchor":[114.88,33.73],"shape":{"_m":[[17]]}},{"title":"吴","role":"rival","tint":"#2f7f7a","anchor":[120.4,31.4],"shape":{"_m":[[18]]}},{"title":"越","role":"rival","tint":"#7a5f8c","anchor":[120.5,30.05],"shape":{"_m":[[19]]}},{"title":"鲁","role":"rival","tint":"#5b7fa6","anchor":[117,35.6],"shape":{"_m":[[20]]}},{"title":"宋","role":"rival","tint":"#b57d45","anchor":[115.65,34.42],"shape":{"_m":[[21]]}},{"title":"卫","role":"rival","tint":"#6f8f5c","anchor":[114.6,35.55],"shape":{"_m":[[22]]}}],"d":{"s_chunqiu_a":{"caption":"春秋初期（前770—前686）· 平王东迁与周王室衰微","note":"前770年周平王东迁洛邑，东周开始，进入春秋时期。王畿缩小，周天子逐渐失去对诸侯的实际统治权。秦、郑等诸侯沿各自封域活动，巴、蜀在西南与列国并存。色块为按都城与治所种子推演的势力方位示意。","polities":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14],"prefectures":[],"regions":[]},"s_chunqiu_b":{"caption":"春秋中期前段（前685—前596）· 齐桓首霸与晋楚争霸","note":"齐桓公任用管仲、“尊王攘夷”（前651葵丘会盟）；晋文公城濮败楚（前632）、宋襄公泓水之战（前638）等争霸事件多发生于此段；楚庄王邲之战（前597）北上问鼎中原。色块为势力方位示意，非精确国界。","polities":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14],"prefectures":[],"regions":[]},"s_chunqiu_c":{"caption":"春秋后期前段（前595—前488）· 吴兴东南与晋楚相持","note":"前546年晋楚弭兵之会后中原大战稍缓；东南吴国迅速崛起，吴王阖闾任用孙武、伍子胥，前506年柏举之战攻破楚都郢。吴越开始在东南竞逐，巴、蜀仍处西南。","polities":[0,1,2,15,4,5,16,7,8,17,10,11,12,13,14,18,19],"prefectures":[],"regions":[]},"s_chunqiu_d":{"caption":"春秋末期（前488—前476）· 吴越争霸与三家分晋前奏","note":"前487年宋灭曹，曹地从春秋版图退出（地图示意周边重划）；吴越争霸激烈（夫椒之战后勾践卧薪尝胆），晋国内部韩赵魏智等卿大夫势力膨胀。前475年战国开始（本图下一时期起接续）。","polities":[0,1,2,20,4,5,21,7,22,17,10,12,13,14,18,19],"prefectures":[],"regions":[]}}};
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
