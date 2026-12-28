// Peak and loudness of a fast run, rendered offline.
import { build } from 'esbuild'; import { launch } from './browser.mjs';
const r = await build({ stdin: { contents: "import {Sound} from './src/view/audio.js'; window.Sound=Sound;", resolveDir: '.' }, bundle: true, write: false, format: 'iife' });
const b = await launch(); const p = await b.newPage(); await p.goto('about:blank'); await p.addScriptTag({ content: r.outputFiles[0].text });
console.log(await p.evaluate(async () => { const ctx = new OfflineAudioContext(2, 48000 * 16, 48000); let t = 0; Object.defineProperty(ctx, 'currentTime', { get: () => t }); const s = new Sound(); s.attach(ctx); let n = 0; for (t = 0; t < 12.5; t += 1 / 60) { s.pulse(t < 11.6, Math.min(2, Math.floor(n / 9))); if (n < 27 && t >= n * 0.42) { s.lit(n, 0); n++; } if (Math.random() < 0.3) s.ghost(Math.min(26, n), 0.3); if (n === 12 && Math.random() < 0.02) s.miss(); } const o = await ctx.startRendering(); let k = 0; let q = 0; for (const c of [0, 1]) for (const v of o.getChannelData(c)) { k = Math.max(k, Math.abs(v)); q += v * v; } return `peak ${k.toFixed(2)} rms ${(10 * Math.log10(q / 2 / o.length)).toFixed(1)} dB`; }));
await b.close();
