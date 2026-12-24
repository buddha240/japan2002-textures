// The button on the head unit: everything you can put on, round in a wheel. Turn it until the one you want is at the top.
import { DISCS } from './discs.js';
const $ = (id) => document.getElementById(id),
  HUE = ['#c8483a', '#2e6fc4', '#2f9a68', '#d49a1c', '#8a4fc0', '#c04a80', '#4a8c9a'];
let list = [],
  at = 0,
  spin = 0,
  pick = null,
  tick = null;
function lay() {
  const n = list.length,
    ring = $('mdring');
  [...ring.children].forEach((b, i) => {
    const a = ((i - spin) / n) * 6.2832 - 1.5708;
    b.style.left = `${50 + Math.cos(a) * 39}%`;
    b.style.top = `${50 + Math.sin(a) * 39}%`;
    b.classList.toggle('on', i === at);
  });
  const [id, name, kind] = list[at];
  $('mdname').textContent = name;
  $('mdfrom').textContent = DISCS[id]
    ? `MiniDisc from ${DISCS[id].from}`
    : kind === 'CD'
      ? 'Your CD'
      : id === 'off'
        ? 'Just the engine'
        : 'On the radio';
}
export const mdwheel = {
  open: false,
  show(items, current, onPick, onTick) {
    list = items;
    pick = onPick;
    tick = onTick;
    at = spin = Math.max(
      0,
      list.findIndex((q) => q[0] === current),
    );
    this.open = true;
    let discs = 0;
    $('mdring').replaceChildren(
      ...list.map(([id, name, kind], i) => {
        const b = Object.assign(document.createElement('button'), {
          className: kind === 'MD' ? 'md' : 'st',
          textContent: id === 'off' ? 'Off' : name,
          onclick: () => {
            at = i;
            this.take();
          },
        });
        if (kind === 'MD') b.style.setProperty('--c', HUE[discs++ % HUE.length]);
        return b;
      }),
    );
    $('mdw').hidden = false;
    lay();
    $('mdring').children[at].focus({ preventScroll: true });
  },
  // the short way round, so the wheel never whips all the way back
  turn(d) {
    if (!this.open) return;
    const n = list.length;
    at = (at + d + n) % n;
    spin += d;
    lay();
    $('mdring').children[at].focus({ preventScroll: true });
    tick?.();
  },
  take() {
    if (!this.open) return;
    const id = list[at][0];
    this.shut();
    pick(id);
  },
  shut() {
    if (!this.open) return;
    this.open = false;
    $('mdw').hidden = true;
    document.activeElement?.blur?.();
  },
};
$('mdback').onclick = () => mdwheel.shut();
$('mdw').addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    mdwheel.turn(Math.sign(e.deltaY));
  },
  { passive: false },
);
$('mdl').onclick = () => mdwheel.turn(-1);
$('mdr').onclick = () => mdwheel.turn(1);
