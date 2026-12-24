// Shop signs. One painter for all of them, with a lettering style for each kind of place.
export const FONT = {
  brush: (z) => `400 ${z}px "Yuji Syuku","Noto Sans JP",serif`, // izakaya, ramen, yakitori, sake
  heavy: (z) => `400 ${z}px "Dela Gothic One","Noto Sans JP",sans-serif`, // garages, parts, pachinko, video
  pop: (z) => `400 ${z}px "Mochiy Pop One","Noto Sans JP",sans-serif`, // karaoke, curry, arcade, konbini
  mincho: (z) => `800 ${z}px "Shippori Mincho","Noto Sans JP",serif`, // coffee, bars, books, hotels
  plain: (z) => `900 ${z}px "Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif`, // road signs
};
export const FACES = [
  '400 40px "Yuji Syuku"',
  '400 40px "Dela Gothic One"',
  '400 40px "Mochiy Pop One"',
  '800 40px "Shippori Mincho"',
];
// text centred in a box, squeezed only if it has to be, with a soft shadow so it reads at night
function word(c, t, x, y, z, maxw, style, fg, edge) {
  c.font = FONT[style](z);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (edge) {
    c.lineJoin = 'round';
    c.lineWidth = z * 0.16;
    c.strokeStyle = edge;
    c.strokeText(t, x, y, maxw);
  }
  c.fillStyle = fg;
  c.fillText(t, x, y, maxw);
}
const upright = (ch) => (ch === 'ー' ? '｜' : ch);
export function paint(c, x, y, w, h, { jp, small = '', bg, fg, style = 'plain' }) {
  const tall = h > w * 1.4,
    m = Math.min(w, h);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = bg;
  c.fillRect(x, y, w, h);
  // a lit box: brighter in the middle, darker at the ends
  const g = tall ? c.createLinearGradient(x, y, x + w, y) : c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#00000038');
  g.addColorStop(0.5, '#ffffff14');
  g.addColorStop(1, '#00000048');
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  // a real light box: a metal surround with its screws, the faint bars of the tubes behind the face, and a bit of street grime
  for (let i = 1; i < 4; i++) {
    const at = i / 4,
      s = tall
        ? c.createLinearGradient(x + w * at - m * 0.14, y, x + w * at + m * 0.14, y)
        : c.createLinearGradient(x, y + h * at - m * 0.14, x, y + h * at + m * 0.14);
    s.addColorStop(0, '#ffffff00');
    s.addColorStop(0.5, '#ffffff0d');
    s.addColorStop(1, '#ffffff00');
    c.fillStyle = s;
    c.fillRect(x, y, w, h);
  }
  const grime = c.createLinearGradient(x, y + h * 0.7, x, y + h);
  grime.addColorStop(0, '#20140800');
  grime.addColorStop(1, '#20140850');
  c.fillStyle = grime;
  c.fillRect(x, y + h * 0.7, w, h * 0.3);
  for (let i = 0; i < 9; i++) {
    const px = x + (((i * 0.618) % 1) * 0.9 + 0.05) * w;
    c.fillStyle = '#1a10061c';
    c.fillRect(px, y, Math.max(1, m * 0.008), h * (0.12 + ((i * 0.37) % 0.3)));
  }
  const e = Math.max(3, m * 0.055);
  c.lineWidth = e;
  c.strokeStyle = '#5d6064';
  c.strokeRect(x + e / 2, y + e / 2, w - e, h - e);
  c.lineWidth = Math.max(1, e * 0.22);
  c.strokeStyle = '#c4c8cc';
  c.strokeRect(x + e * 0.16, y + e * 0.16, w - e * 0.32, h - e * 0.32);
  c.strokeStyle = '#00000066';
  c.strokeRect(x + e, y + e, w - e * 2, h - e * 2);
  c.fillStyle = '#d8dadd';
  for (const px of [x + e / 2, x + w - e / 2])
    for (const py of [y + e / 2, y + h - e / 2]) {
      c.beginPath();
      c.arc(px, py, e * 0.2, 0, 7);
      c.fill();
    }
  if (tall) {
    const chars = [...jp],
      head = small ? h * 0.15 : 0,
      room = h - head - m * 0.34,
      z = Math.min(w * 0.7, room / chars.length),
      mid = y + head + (h - head) / 2;
    if (small) {
      c.fillStyle = fg;
      c.fillRect(x + w * 0.14, y + head + m * 0.04, w * 0.72, 3);
      word(c, small, x + w / 2, y + m * 0.1 + head / 2, z * 0.42, w * 0.78, style, fg);
    }
    chars.forEach((ch, i) =>
      word(c, upright(ch), x + w / 2, mid + (i - (chars.length - 1) / 2) * z, z * 0.96, w * 0.8, style, fg),
    );
  } else {
    const big = small ? h * 0.52 : h * 0.62,
      pad = h * 0.22;
    word(
      c,
      jp,
      x + w / 2,
      y + h * (small ? 0.4 : 0.53),
      big,
      w - pad * 2,
      style,
      fg,
      style === 'pop' ? '#00000066' : null,
    );
    if (small) word(c, small, x + w / 2, y + h * 0.78, h * 0.19, w - pad * 2, style === 'brush' ? 'mincho' : style, fg);
  }
  c.restore();
}
// every Japanese character on any sign, so the lettering is loaded before the signs are painted
export const CHARS =
  '　、。〜あいうえおかがきぎくけこごさざしじすせそぞただちっつてでとどなにねのはばひびぶへべほまみむめもゃやゆょよらりるれろわをんァアィイウエォオカキギクグケゲコサザシジスズセソタダチッツテデトドナニネハバパヒビピフブプホボマミムメモャヤュユラリルレロン・ー一万丈三上両中丸主乗事交京人今仕付仲休会伝佐価便俺傷働像光全八内円写出分切前助動北千取口古司品問喫営器四回図国堂場塗壊夏外夜大天夫好娘寝寿尾居届屋山岡岸峠帰幌店座当待愛成戸手持掘換援救新方日早明昔星時晩暴書替月期本札杉来東松根森検業楽様横機歌歓正毎気水求決沢河油洗派浜海温港湾満源滑火炭点烏焼熱片牛特王珈現琲生用田番発盛盤直真石神祭福空立竜箱組線繁羽聞肉腰腹自舟花若茶華薬藤行街表装西見語請買走足路車迎通速遊道部酒酸野金鈑銀鎖長門閉間雪電靴音頃預頼題願風食館馬高鮨鳥鷹麺黒！？｜';
