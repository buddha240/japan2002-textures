// Opens every kind of place, lets it run for a moment, takes a picture and reports any errors.
//   node tools/check-looks.js                    every place, PS2 classic
//   node tools/check-looks.js --gfx=3            the same on ultra (0 classic, 1 high, 2 high lighter, 3 ultra)
//   node tools/check-looks.js --only=docks,home  just some of them
// Pictures go to /tmp/looks, or --out=folder. Needs: npm i --no-save playwright three@0.160.0
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const { chromium } = require('playwright');
const SITE = path.join(__dirname, '..', 'site');
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
const gfx = +arg('gfx', 0),
  only = arg('only', '').split(',').filter(Boolean),
  out = arg('out', '/tmp/looks');
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.mp3': 'audio/mpeg' };
// name, step in main.js, options, frames to run first
const PLACES = [
  ['bus', 1, {}, 120],
  ['ride', 3, {}, 120],
  ['lot', 4, { mode: 'night' }, 60],
  ['docks', 5, {}, 60],
  ['gear', 7, {}, 40],
  ['track', 8, { v: 'fox' }, 60],
  ['home', 13, {}, 40],
  ['soba', 14, {}, 40],
  ['road', 15, {}, 60],
  ['bay', 16, {}, 40],
  ['city', 19, {}, 60],
  ['express', 20, {}, 60],
  ['market', 21, { at: 'market' }, 60],
  ['garage', 22, {}, 40],
  ['trip', 23, {}, 60],
  ['metro', 25, {}, 60],
];
let three;
try {
  three = path.join(path.dirname(require.resolve('three')), 'three.module.min.js');
} catch {} // not installed: the page fetches it from the web as usual

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const server = http.createServer((q, r) => {
    const name = q.url.split('?')[0];
    fs.readFile(path.join(SITE, name === '/' ? 'index.html' : name), (e, d) => {
      r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(name === '/' ? '.html' : name)] || 'text/html' });
      r.end(e ? '' : d);
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const url = `http://127.0.0.1:${server.address().port}/`;
  let bad = 0;
  // a fresh page for each place: going through all of them in one page runs a small machine out of memory
  async function look([name, step, o, frames]) {
    const errors = [];
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text());
    });
    await page.route('**/fonts.googleapis.com/**', (r) => r.abort());
    if (three)
      await page.route('**/three.module.min.js', (r) => r.fulfill({ path: three, contentType: 'text/javascript' }));
    try {
      await page.goto(url);
      await page.waitForFunction('window.ride', null, { timeout: 60000 });
      const jpg = await page.evaluate(
        ([step, o, frames, gfx]) => {
          ride.stop();
          Object.assign(ride.G.save, { night: 5, cash: 400000, home: 1, gas: 1, wx: 'clear', gfx });
          Object.assign(ride.G.save, { met: ['Dex', 'Kenji', 'Mio', 'Tasha'], flags: { p: 5, last: 3 } });
          dispatchEvent(new Event('resize')); // picks up the graphics setting
          ride.start(step, o);
          for (let i = 0; i < frames; i++) ride.step(1 / 30);
          ride.draw();
          return document.querySelector('#view').toDataURL('image/jpeg', 0.9);
        },
        [step, o, frames, gfx],
      );
      fs.writeFileSync(path.join(out, `${name}-${gfx}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
    } catch (e) {
      errors.push(e.message);
    }
    await page.close().catch(() => {});
    if (errors.length) bad++;
    console.log(errors.length ? 'FAIL' : 'ok  ', name, [...new Set(errors)].slice(0, 3).join(' | ').slice(0, 600));
  }
  const todo = PLACES.filter((p) => !only.length || only.includes(p[0]));
  if (!todo.length) throw new Error('No such place. Pick from: ' + PLACES.map((p) => p[0]).join(', '));
  const worker = async () => {
    while (todo.length) await look(todo.shift());
  };
  await Promise.all([worker(), worker(), worker()]);
  await browser.close();
  server.close();
  console.log(bad ? `${bad} place(s) with errors` : 'No errors', `- pictures in ${out}`);
  process.exit(bad ? 1 : 0);
})();
