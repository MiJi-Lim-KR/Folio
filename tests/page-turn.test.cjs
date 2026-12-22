const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
function harness() {
  const scheduled = new Map(), classes = new Set(), mounted = new Set(), targets = [];
  let handle = 0, draws = 0, transforms = 0;
  const ctx = new Proxy({}, { get(o, k) { if (k === 'createLinearGradient') return () => ({ addColorStop() { } }); if (k === 'drawImage') return (...a) => { assert.ok(a.slice(1).every(Number.isFinite)); draws++ }; if (k === 'save') return () => { transforms++ }; if (k === 'restore') return () => { transforms--; assert.ok(transforms >= 0) }; return () => { } }, set() { return true } });
  const makeImage = (w = 450, h = 300) => ({ getBoundingClientRect: () => ({ width: w, height: h }) });
  const paper = { querySelectorAll: () => [makeImage(), makeImage()], getBoundingClientRect: () => ({ width: 900, height: 300 }), append(c) { mounted.add(c) }, classList: { add(c) { classes.add(c) }, remove(c) { classes.delete(c) } } };
  const document = { createElement: () => ({ style: {}, setAttribute() { }, getContext: () => ctx, remove() { mounted.delete(this) } }) };
  const sandbox = { document, window: { devicePixelRatio: 1 }, Image: class { complete = true; naturalWidth = 1440; naturalHeight = 960 }, requestAnimationFrame: f => { scheduled.set(++handle, f); return handle }, cancelAnimationFrame: i => scheduled.delete(i) };
  vm.createContext(sandbox); vm.runInContext(fs.readFileSync('dist/page-turn.js', 'utf8') + '\nthis.PaperTurn=PaperTurn;', sandbox);
  const engine = new sandbox.PaperTurn(paper, i => i >= 0 && i < 6 ? { src: 'demo' + i } : null, i => targets.push(i));
  return { engine, classes, mounted, targets, get draws() { return draws }, get transforms() { return transforms }, advance() { for (let now = 0; now <= 1000; now += 20) { const list = [...scheduled.entries()]; scheduled.clear(); for (const [, f] of list) f(now) } } };
}
test('forward and reverse curls render textured fronts and backs and commit once', () => {
  for (const dir of [1, -1]) {
    const h = harness(), from = dir > 0 ? 0 : 2, to = dir > 0 ? 2 : 0;
    assert.equal(h.engine.begin({ from, to, dir }), true);
    assert.equal(h.engine.begin({ from, to, dir }), false);
    for (const t of [0, .15, .4, .5, .6, .85, 1]) h.engine.draw(t, .4);
    assert.ok(h.draws > 300); assert.equal(h.transforms, 0);
    h.engine.settle(true); h.advance();
    assert.deepEqual(h.targets, [to]); assert.equal(h.mounted.size, 0); assert.equal(h.classes.size, 0); assert.equal(h.engine.active, null);
  }
});
test('released short drag returns to the original spread without committing', () => {
  const h = harness(); h.engine.begin({ from: 0, to: 2, dir: 1 }); h.engine.draw(.2, .7); h.engine.settle(false); h.advance();
  assert.deepEqual(h.targets, []); assert.equal(h.mounted.size, 0); assert.equal(h.engine.active, null); assert.equal(h.transforms, 0);
});
test('cancelling an in-flight turn clears canvas and pending animation', () => {
  const h = harness(); h.engine.begin({ from: 2, to: 4, dir: 1 }); h.engine.settle(true); h.engine.cancel(); h.advance();
  assert.deepEqual(h.targets, []); assert.equal(h.mounted.size, 0);
});
