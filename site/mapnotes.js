// What you have driven, kept for the paper map. Only numbers: which stretches of which road, two hundred metres at a time
export const BIN = 200,
  LOOP = 96;
function add(G, key, bin) {
  const M = (G.save.map ||= {});
  M.here = [key, bin];
  if ((M[key] ||= []).includes(bin)) return;
  M[key].push(bin);
  G.store();
}
// a little sun goes on the map where you watched one come up
export function noteSun(G) {
  const M = G.save.map;
  if (!M?.here || (M.suns ||= []).some((q) => q.join() === M.here.join())) return;
  M.suns.push([...M.here]);
  G.store();
}
// round the expressway: f is how far round, 0 to 1 from the north, whichever way you are going
export const noteLoop = (G, f) => add(G, 'loop', Math.floor(f * LOOP) % LOOP);
// out on a drive: tr is the trip, s how far along the road as it was built
export function noteDrive(G, ROUTES, tr, s, len) {
  if (tr?.lake) return add(G, tr.lake === 'air' ? 'air' : 'lake', Math.floor(s / BIN));
  if (!tr?.route || tr.bus) return;
  const R = ROUTES[tr.route];
  if (tr.spur != null) {
    const v = R.side[tr.spur];
    // a side road on a drive between two tracks still belongs to the track it was on
    let key = `${tr.route}/${tr.spur}`;
    if (R.link)
      for (const id of R.link)
        ROUTES[id].side.forEach((q, i) => {
          if (ROUTES[id].seed + 100 + i === v[3]) key = `${id}/${i}`;
        });
    return add(G, key, Math.floor(s / BIN));
  }
  const d = tr.leg === 'back' || tr.rev ? len - s : s;
  if (!R.link) return add(G, tr.route, Math.floor(d / BIN));
  const [aLen, mid, bAt] = R.span,
    [a, b] = R.link;
  const whole = (id) => ROUTES[id].zones.reduce((n, z) => n + z[1], 0);
  if (d < aLen) add(G, a, Math.floor((whole(a) - d) / BIN));
  else if (d > aLen + mid) add(G, b, Math.floor((bAt + d - aLen - mid) / BIN));
  else add(G, `link:${tr.route}`, 0);
}
