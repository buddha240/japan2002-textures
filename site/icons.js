// The little pictures on the corner map: a pump for fuel, a fork for food, and so on. Each is a
// dark drawing on a coloured tile, big enough to read on a phone.
const INK = '#140d08';
// every drawing fits a box from -6 to 6
const ART = {
  fuel: (x) => {
    x.fillRect(-5, -6, 7, 12);
    x.beginPath();
    x.moveTo(2, -1);
    x.lineTo(4, -1);
    x.lineTo(4, 4);
    x.lineTo(6, 4);
    x.lineTo(6, -3);
    x.lineTo(3, -6);
    x.stroke();
  },
  food: (x) => {
    // fork and knife
    for (const a of [-5, -3, -1]) x.fillRect(a - 0.5, -6, 1.2, 5);
    x.fillRect(-5.5, -2, 6, 2);
    x.fillRect(-3.6, 0, 2.2, 6);
    x.beginPath();
    x.ellipse(3.8, -2.4, 2, 3.8, 0, 0, 7);
    x.fill();
    x.fillRect(2.8, 0, 2.2, 6);
  },
  shop: (x) => {
    x.fillRect(-5, -2, 10, 8);
    x.beginPath();
    x.arc(0, -2, 3, Math.PI, 0);
    x.stroke();
  },
  drink: (x) => {
    // a can
    x.fillRect(-3.5, -4, 7, 10);
    x.fillRect(-2.5, -6, 5, 1.5);
  },
  cup: (x) => {
    x.fillRect(-5, -2, 8, 7);
    x.beginPath();
    x.arc(3.4, 1, 2.2, -1.5, 1.5);
    x.stroke();
    for (const a of [-3, 0]) x.fillRect(a, -6, 1.4, 2.6);
  },
  glass: (x) => {
    x.beginPath();
    x.moveTo(-5.5, -5.5);
    x.lineTo(5.5, -5.5);
    x.lineTo(0, 0.5);
    x.fill();
    x.fillRect(-0.8, 0, 1.6, 5);
    x.fillRect(-3.5, 4.5, 7, 1.6);
  },
  bed: (x) => {
    x.fillRect(-6, -4, 2, 10);
    x.fillRect(-6, 1, 12, 3);
    x.fillRect(4, 1, 2, 5);
    x.fillRect(-3, -2, 3.5, 2.5);
  },
  bath: (x) => {
    // the hot spring mark
    x.beginPath();
    x.ellipse(0, 3, 6, 3, 0, -0.4, Math.PI + 0.4);
    for (const a of [-3, 0, 3]) {
      x.moveTo(a, 2);
      x.bezierCurveTo(a - 2.5, -1, a + 2.5, -3, a, -6);
    }
    x.stroke();
  },
  torii: (x) => {
    x.fillRect(-6, -5, 12, 2.2);
    x.fillRect(-5, -1.5, 10, 1.6);
    x.fillRect(-3.8, -4, 1.8, 10);
    x.fillRect(2, -4, 1.8, 10);
  },
  p: (x) => letter(x, 'P'),
  wc: (x) => letter(x, 'WC', 9),
  wrench: (x) => {
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(-4.5, 4.5);
    x.lineTo(1.5, -1.5);
    x.stroke();
    x.beginPath();
    x.arc(2.5, -2.5, 3, 0.1, 4.6);
    x.stroke();
  },
  star: (x) => {
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        r = i % 2 ? 2.8 : 6.5;
      x.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
    }
    x.fill();
  },
  game: (x) => {
    x.fillRect(-6, -3, 12, 7);
    x.save();
    x.fillStyle = '#fff';
    x.fillRect(-4.5, -0.3, 3.6, 1.2);
    x.fillRect(-3.3, -1.5, 1.2, 3.6);
    x.fillRect(1.5, -0.8, 1.6, 1.6);
    x.fillRect(3.4, 0.8, 1.6, 1.6);
    x.restore();
  },
  note: (x) => {
    x.beginPath();
    x.ellipse(-2, 3.8, 2.8, 2.2, 0, 0, 7);
    x.fill();
    x.fillRect(-0.4, -6, 1.6, 10);
    x.fillRect(0, -6, 5, 2.4);
  },
  home: (x) => {
    x.beginPath();
    x.moveTo(-6.5, -0.5);
    x.lineTo(0, -6.5);
    x.lineTo(6.5, -0.5);
    x.fill();
    x.fillRect(-4.5, -1, 9, 7);
  },
  door: (x) => {
    x.strokeRect(-3.5, -6, 7, 12);
    x.fillRect(0.8, -0.5, 1.8, 1.8);
  },
  exit: (x) => {
    // a road peeling off
    x.lineWidth = 2.6;
    x.beginPath();
    x.moveTo(-3, 6);
    x.lineTo(-3, 1);
    x.lineTo(3, -4);
    x.stroke();
    x.beginPath();
    x.moveTo(6, -6.5);
    x.lineTo(-0.5, -5.5);
    x.lineTo(5, 0.5);
    x.fill();
  },
  car: (x) => {
    x.fillRect(-6, -1, 12, 4.5);
    x.beginPath();
    x.moveTo(-4, -1);
    x.lineTo(-2, -5);
    x.lineTo(2.5, -5);
    x.lineTo(4.5, -1);
    x.fill();
    x.fillRect(-5, 3, 2.5, 2.5);
    x.fillRect(2.5, 3, 2.5, 2.5);
  },
  plane: (x) => {
    x.fillRect(-1.2, -6.5, 2.4, 13);
    x.beginPath();
    x.moveTo(0, -3);
    x.lineTo(6.5, 2);
    x.lineTo(-6.5, 2);
    x.fill();
    x.fillRect(-3, 4, 6, 1.6);
  },
  boat: (x) => {
    x.beginPath();
    x.moveTo(-6.5, 1);
    x.lineTo(6.5, 1);
    x.lineTo(3.5, 5.5);
    x.lineTo(-3.5, 5.5);
    x.fill();
    x.beginPath();
    x.moveTo(-0.5, -6.5);
    x.lineTo(5, -0.5);
    x.lineTo(-0.5, -0.5);
    x.fill();
  },
};
function letter(x, t, size = 13) {
  x.font = `bold ${size}px sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(t, 0, 0.8);
  x.textBaseline = 'alphabetic';
}
// one tile, centred on px, py
export function pin(x, name, px, py, colour, size = 19) {
  x.save();
  x.translate(px, py);
  x.scale(size / 19, size / 19);
  x.fillStyle = colour;
  x.strokeStyle = INK;
  x.lineWidth = 1.5;
  x.beginPath();
  x.roundRect(-9.5, -9.5, 19, 19, 5);
  x.fill();
  x.stroke();
  x.fillStyle = x.strokeStyle = INK;
  x.lineWidth = 1.8;
  x.lineCap = x.lineJoin = 'round';
  ART[name](x);
  x.restore();
}
// what a spot you can walk up to is for, going by what it says (no picture: a plain dot)
const WORDS = [
  [/vending|cold bottle|cold drinks|coffee milk/i, 'drink'],
  [/bathroom/i, 'wc'],
  [/phone/i, null],
  [/hot water|bath/i, 'bath'],
  [/sleep|futon/i, 'bed'],
  [/bar\b/i, 'glass'],
  [/tea and/i, 'cup'],
  [/ramen|udon|taiyaki|takoyaki|rice balls|snacks|hot food|soft ice|sushi|radish|broth|counter|picnic/i, 'food'],
  [/fighting|claw/i, 'game'],
  [/song/i, 'note'],
  [/parts|shelves|souvenirs/i, 'wrench'],
  [/pray|fortune|wishes/i, 'torii'],
  [/go inside|back outside|into the/i, 'door'],
  [/boat|stone/i, 'boat'],
  [/planes|apron/i, 'plane'],
  [/sunrise|look out|photo|sparkler|vote/i, 'star'],
];
export const iconFor = (label) => WORDS.find(([re]) => re.test(label))?.[1] || null;
