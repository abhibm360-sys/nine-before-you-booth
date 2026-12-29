import { build } from 'esbuild';
import { mkdir, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
const F = 'node_modules/@fontsource/baloo-2/';
await rm('dist', { recursive: true, force: true }); await mkdir('dist/web/fonts', { recursive: true }); await mkdir('dist/one', { recursive: true });
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari15'], outfile: 'dist/web/game.js', legalComments: 'none' });
await build({ entryPoints: ['src/style.css'], bundle: true, minify: true, external: ['fonts/*'], outfile: 'dist/web/style.css' });
await copyFile('src/index.html', 'dist/web/index.html');
for (const w of [600, 800]) await copyFile(`${F}files/baloo-2-latin-${w}-normal.woff2`, `dist/web/fonts/baloo-${w}.woff2`);
await copyFile(`${F}LICENSE`, 'dist/web/fonts/OFL.txt');
let css = await readFile('dist/web/style.css', 'utf8');
for (const w of [600, 800]) css = css.replace(new RegExp(`url\\(["']?fonts/baloo-${w}\\.woff2["']?\\)`), `url(data:font/woff2;base64,${(await readFile(`dist/web/fonts/baloo-${w}.woff2`)).toString('base64')})`);
const js = (await readFile('dist/web/game.js', 'utf8')).replace(/<\/script/g, '<\\/script');
const html = (await readFile('src/index.html', 'utf8')).replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`).replace('<script src="game.js"></script>', () => `<script>${js}</script>`);
await writeFile('dist/one/index.html', html);
// the edition for the web: the same file with one word changed, and a card for shared links
const page = process.env.PAGE_URL || 'https://abhibm360-sys.github.io/lanternquake/nine-before-you/'; const card = `<meta property="og:type" content="website"><meta property="og:title" content="Nine Before You"><meta property="og:description" content="Light 27 lanterns. Beat nine ghosts. Then dare a friend with yours."><meta property="og:url" content="${page}"><meta property="og:image" content="${page}cover.jpg"><meta name="twitter:card" content="summary_large_image">`;
await mkdir('dist/home', { recursive: true }); await writeFile('dist/home/index.html', html.replace('data-edition="booth"', 'data-edition="home"').replace('<meta name="theme-color"', `${card}\n<meta name="theme-color"`)); console.log(`single file ${(html.length / 1024).toFixed(0)} KB`);
