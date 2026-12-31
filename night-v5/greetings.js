'use strict';
// 编辑器和示例共用默认文案。已保存的礼物有自己独立的文案。
const settings = window.TreeConfig || {};
const personalDefaults = {
  to: String(settings.to || '').slice(0,48),
  from: String(settings.from || '').slice(0,48),
  wish: String(settings.wish || '愿这个冬夜，有一束光专为你亮起。').slice(0,360),
};
function exampleTree() {
  const positions = [[.66,-.36],[.39,.25],[.55,-.21],[.24,.33]];
  const fallback = ['blue','rose','silver','amber'];
  const colors = Array.isArray(settings.colors) ? settings.colors : [];
  const star = crownTones.find(item => item.name === settings.star);
  const {to,wish,from} = personalDefaults;
  return {
    v: 6, t: star?.id || 'gold', a: .36, n: [to,wish,from],
    d: positions.map(([y,side], i) => {
      const color = Night.palette.find(item => item.name === colors[i]);
      return [color?.id || fallback[i],y,side];
    }),
    o: [], g: 'meteor', p: ''
  };
}
const TreeLetter = (() => {
  function capture(app) {
    const round = (v) => Math.round(v * 1000000) / 1000000;
    return {
      v: 6,
      t: app.tone,
      a: round(app.angle % (Math.PI * 2)),
      n: [app.fields.to, app.fields.wish, app.fields.from],
      d: app.drops.map((p) => [Night.palette[p.color].id, round(p.y), round(p.side || 0)]),
      o: app.ornaments.map((p) => [p.id, round(p.x), round(p.y), round(p.z)]),
      g: app.galaxyMode === 'constellation' ? 'constellation' : 'meteor',
      p: app.photo || '',
    };
  }
  function validPhoto(photo) {
    if (photo === '') return true;
    const prefix = 'data:image/jpeg;base64,';
    const limit = 240 * 1024;
    if (typeof photo !== 'string' || !photo.startsWith(prefix) || photo.length > prefix.length + 4 * Math.ceil(limit / 3)) return false;
    const encoded = photo.slice(prefix.length);
    if (encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return false;
    let bytes;
    try {
      bytes = atob(encoded);
    } catch {
      return false;
    }
    const byte = (at) => bytes.charCodeAt(at);
    const word = (at) => byte(at) * 256 + byte(at + 1);
    if (bytes.length < 12 || bytes.length > limit || word(0) !== 0xffd8 || word(bytes.length - 2) !== 0xffd9) return false;
    let dimensions = false;
    for (let offset = 2; offset < bytes.length - 2;) {
      if (byte(offset++) !== 0xff) return false;
      while (byte(offset) === 0xff) offset++;
      const marker = byte(offset++);
      const length = word(offset);
      if (!Number.isFinite(length) || length < 2 || offset + length > bytes.length - 2) return false;
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        if (length < 11 || byte(offset + 2) !== 8) return false;
        const height = word(offset + 3), width = word(offset + 5);
        if (!height || !width || height > 1000 || width > 1000) return false;
        dimensions = true;
      }
      if (marker === 0xda) return dimensions && length >= 8 && offset + length < bytes.length - 2;
      offset += length;
    }
    return false;
  }
  function unpack(data) {
    const good = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
    const drops = [];
    for (const row of data.d) {
      if (!Array.isArray(row)) continue;
      const [id, y] = row,
        color = Night.palette.findIndex((p) => p.id === id);
      if (color >= 0 && good(y, 0, 1))
        drops.push({ color, y, side: 0, time: -20, seed: 0, from: { x: 0.5, y: 0.5 } });
    }
    const ornaments = [];
    for (const row of data.o) {
      if (!Array.isArray(row)) continue;
      const [id, x, y, z] = row;
      if (Night.ornamentKinds.has(id) && good(x, -1, 1) && good(y, -0.1, 1.2) && good(z, -1, 1))
        ornaments.push({ id, x, y, z, time: -20 });
    }
    const text = (v, size) => (typeof v === 'string' ? v.slice(0, size) : '');
    return {
      drops,
      ornaments,
      tone: crownTones.some((c) => c.id === data.t) ? data.t : 'gold',
      angle: good(data.a, -8, 8) ? data.a : 0.36,
      galaxyMode: data.v === 6 && data.g === 'constellation' ? 'constellation' : 'meteor',
      photo: data.v === 6 && validPhoto(data.p) ? data.p : '',
      fields: {
        to: text(data.n[0], 48),
        wish: text(data.n[1], 360) || personalDefaults.wish,
        from: text(data.n[2], 48),
      },
    };
  }
  return {capture,unpack};
})();
