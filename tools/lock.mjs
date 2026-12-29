// The lock on the booth settings, tried with a real mouse and keyboard.
import { serve, launch } from './browser.mjs';
const { server, port } = await serve('dist/web'); const b = await launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(`http://127.0.0.1:${port}/index.html?dev=1`); await p.waitForFunction(() => document.documentElement.dataset.ready === '1');
const open = () => p.evaluate(() => document.getElementById('booth').open); const close = () => p.evaluate(() => document.getElementById('booth').close());
const box = await p.locator('#gear').boundingBox(); const x = box.x + box.width / 2; const y = box.y + box.height / 2; const out = {};
out.corner = box.x < 40 && box.y > 640;
await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(120); await p.mouse.up(); await p.waitForTimeout(200); out['a click opens nothing'] = !(await open());
await p.mouse.down(); await p.waitForTimeout(700); out['label while held'] = await p.locator('#gear').textContent(); await p.mouse.move(x + 300, y - 200); await p.waitForTimeout(900); out['sliding off opens nothing'] = !(await open()); await p.mouse.up();
await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(1400); await p.mouse.up(); out['holding opens'] = await open(); await close();
await p.locator('#gear').focus(); await p.keyboard.down('Enter'); await p.waitForTimeout(600); await p.keyboard.down('Enter'); await p.waitForTimeout(800); out['holding Enter opens'] = await open(); await p.keyboard.up('Enter'); await close();
await p.locator('#gear').focus(); await p.keyboard.press('Space'); await p.waitForTimeout(1400); out['a short Space opens nothing'] = !(await open());
console.log(JSON.stringify(out, null, 1)); await b.close(); server.close();
