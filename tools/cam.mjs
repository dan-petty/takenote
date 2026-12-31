// Takes pictures of the page with two browsers that stay open, so that a picture needs seconds and not a minute.
// usage: node tools/cam.mjs OUTDIR name1 'scene=workshop&arg=violin&style=copper&explode=.7' [name2 'query2' ...]
//        a name with .jpg at its end gives a JPEG, each other name a PNG
//        node tools/cam.mjs stop   ends the browsers and the file servers. It refuses while other jobs use them or wait; stop --all ends them anyway
// env: SIZE=1100x720  PX=8e5 (drawn pixels)  EVAL='js to run in the page before each picture'  JS_ONLY=1 prints the result of EVAL and takes no picture
//      LIVE=1 runs the page with movement  WAIT=300 more ms before the picture  CAM_PAGE=9378 the port of the file server: a copy of the project in another folder needs its own
//      GPU_BROWSER_WS=ws://127.0.0.1:13000/... the address of a Playwright server: its browser, on a graphics card, draws in place of the two local ones. It has 4 places.  GPU_BROWSER_RELEASE=1.66.1 the release of this server
//      tools/far.sh node tools/cam.mjs ... starts such a server, sets both and stops it
// It needs Podman and the Playwright image, or such a server. query keys: scene, arg, style, explode 0..1, az (degrees, 45 is the usual view), zoom, labels=0, ui=0 (only the drawing)
import { execFileSync, spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { far, hidden } from './far.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), name = 'takenote-cam', house = n => (n ? `${name}-${n + 1}` : name), image = process.env.CAM_IMAGE || 'mcr.microsoft.com/playwright:v1.65.1-noble', HOUSES = 2, MOST = 2, FAR = process.env.GPU_BROWSER_WS, PLACES = { 0: [0, 1], 1: [2, 3], far: [4, 5, 6, 7] }, PAGE = +process.env.CAM_PAGE || 9378, sleep = t => new Promise(r => setTimeout(r, t)), locks = path.join(os.tmpdir(), name);
const run = (c, a, o = {}) => execFileSync(c, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...o }).trim(), answers = async (url, ms = 1500) => { try { return (await fetch(url, { signal: AbortSignal.timeout(ms) })).ok; } catch { return false; } };
const args = process.argv.slice(2); fs.mkdirSync(locks, { recursive: true });
if (args[0] === 'stop') { const busy = fs.readdirSync(locks).filter(f => /^(slot|wait)-/.test(f)).map(f => (f[0] === 's' ? fs.readFileSync(path.join(locks, f), 'utf8') : f.split('-')[2])).filter(p => { try { process.kill(+p, 0); return p; } catch { return false; } }); if (busy.length && args[1] !== '--all') { console.log(`Nothing was stopped: ${busy.length} other jobs use the browser or wait for it.`); process.exit(1); } for (let n = 0; n < HOUSES; n++) try { run('podman', ['rm', '-f', house(n)]); } catch {} for (const f of fs.readdirSync(locks).filter(f => f.startsWith('server'))) { try { process.kill(+fs.readFileSync(path.join(locks, f), 'utf8')); } catch {} fs.rmSync(path.join(locks, f), { force: true }); } process.exit(0); }

/** A place for one page, first come, first served. Each of the two browsers has two places, because one browser draws all its pages with one process. The far browser has four, and its jobs stand in a line of their own. Each job in the line has a file with its time and its process. A file whose owner has gone counts no more. */
const alive = pid => { try { process.kill(+pid, 0); return true; } catch { return false; } }, drop = f => f && fs.rmSync(path.join(locks, f), { force: true });
const line = () => fs.readdirSync(locks).filter(f => f.startsWith('wait-') && f.endsWith('-far') === !!FAR).sort((a, b) => a.split('-')[1] - b.split('-')[1]).filter(f => alive(f.split('-')[2]) || drop(f)); let ticket = null, slot = null, home = FAR ? 'far' : null /* the browser of this job. A local one is known after the first picture */, DOOR = 0, ended = () => process.exit(1);
async function place() {
  const from = Date.now(); ticket = `wait-${from}-${process.pid}-${home ?? 'any'}`; fs.writeFileSync(path.join(locks, ticket), ''); ended = () => { console.log(`NO PICTURE: after ${Math.round((Date.now() - from) / 1000)} s this job still waits for a place in the browser, with ${line().indexOf(ticket)} jobs before it. Give it more time, or run it again later.`); process.exit(1); };
  for (;;) {
    const all = line(), first = all.slice(0, all.indexOf(ticket)).map(f => f.split('-')[3] ?? '0'); // the jobs before this one, and the browser that each of them needs
    for (const i of (home === null ? [0, 2, 1, 3] : PLACES[home]).filter(i => !first.includes('any') && !first.includes(FAR ? 'far' : String(Math.floor(i / MOST))))) { const f = `slot-${i}`; try { fs.writeFileSync(path.join(locks, f), String(process.pid), { flag: 'wx' }); drop(ticket); ticket = null; slot = f; home ??= Math.floor(i / MOST); DOOR = [9377, 9379][home]; ended = () => { console.log('NO PICTURE: this job was ended before its page was open.'); process.exit(1); }; return; } catch { let who = ''; try { who = fs.readFileSync(path.join(locks, f), 'utf8'); } catch {} if (who && !alive(who)) drop(f); }
    }
    await sleep(250);
  }
}
process.on('exit', () => { drop(ticket); drop(slot); }); process.on('SIGTERM', () => ended()); process.on('SIGINT', () => ended());
/** A package of npm, from the cache of this machine. While its archive is there it is not complete. */
const packed = what => { const at = path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'takenote', what); if (!fs.existsSync(path.join(at, 'package.json')) || fs.readdirSync(at).some(f => f.endsWith('.tgz'))) { fs.mkdirSync(at, { recursive: true }); run('sh', ['-c', 'npm pack --silent "$0" >/dev/null && tar xzf ./*.tgz --strip-components=1 && rm ./*.tgz', what], { cwd: at }); } return at; };
/** three.js from a local copy of the pinned version, the file server, and the browser. */
async function open() {
  const cache = packed(/three@[0-9.]+/.exec(fs.readFileSync(path.join(root, 'index.html'), 'utf8'))[0]);
  const page = `http://127.0.0.1:${PAGE}/index.html`, there = await answers(page, 20000) /* where nobody listens the answer comes at once. A server that is only slow would get a second one beside it, and stop would then end the wrong one */, folder = there && decodeURIComponent((await fetch(page)).headers.get('x-folder') || 'another folder');
  if (there && folder !== root) { console.log(`NO PICTURE: the server on port ${PAGE} shows ${folder}, and not ${root}. Set CAM_PAGE to a free port.`); process.exit(1); } // a copy that was left running shows old files
  if (!there) { const p = spawn(process.execPath, [path.join(root, 'tools/serve.mjs')], { env: { ...process.env, PORT: PAGE, VENDOR: cache }, detached: true, stdio: 'ignore' }); p.unref(); fs.writeFileSync(path.join(locks, `server-${PAGE}`), String(p.pid)); for (let i = 0; i < 60 && !await answers(page); i++) await sleep(250); }
  if (FAR) return packed(`playwright-core@${process.env.GPU_BROWSER_RELEASE || '1.66.1'}`);
  const door = `http://127.0.0.1:${DOOR}/json/version`, runs = () => { try { return run('podman', ['inspect', '--format', '{{.State.Running}}', house(home)]) === 'true'; } catch { return false; } };
  // A busy browser can need seconds for an answer. It is not dead, and the pages of other jobs are in it: it gets a minute.
  let up = await answers(door); for (const end = Date.now() + 60000; !up && Date.now() < end && runs();) { await sleep(500); up = await answers(door); }
  if (!up) {
    try { run('podman', ['rm', '-f', house(home)]); } catch {}
    run('podman', ['run', '-d', '--rm', '--init', '--name', house(home), '--network', 'host', '--cgroups', 'disabled', '--shm-size', '512m', image, 'sh', '-c', `exec taskset -c ${home ? '6-15' : '0-9'} nice -n 5 $(ls -d /ms-playwright/chromium-*/chrome-linux64/chrome | head -1) --headless=new --no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --autoplay-policy=no-user-gesture-required --disable-background-timer-throttling --disable-renderer-backgrounding --remote-debugging-port=${DOOR} --user-data-dir=/tmp/p about:blank`]);
    for (let i = 0; i < 60 && !await answers(`http://127.0.0.1:${DOOR}/json/version`); i++) await sleep(250);
  }
}
/** Opens what is not there. One job at a time does it. */
async function ready() {
  const lead = path.join(locks, 'opening'); for (;;) { try { fs.writeFileSync(lead, String(process.pid), { flag: 'wx' }); break; } catch { try { process.kill(+fs.readFileSync(lead, 'utf8'), 0); } catch { fs.rmSync(lead, { force: true }); } await sleep(150); } }
  try { return await open(); } finally { fs.rmSync(lead, { force: true }); }
}
await place(); const client = await ready(); // only now: the browser can end while a job waits
const [w, h] = (process.env.SIZE || '1100x720').split('x').map(Number), out = path.resolve(args[0]); fs.mkdirSync(out, { recursive: true });
const say = s => { if (!/favicon|GPU stall|ReadPixels/.test(s)) console.log(s.slice(0, 700)); }, limit = (p, sec) => Promise.race([p, sleep(sec * 1000).then(() => null)]), none = why => { console.log(`NO PICTURE: ${why}`); process.exit(1); };
/** The messages of the page. */
const tell = (method, p) => { if (method === 'Runtime.consoleAPICalled' && /error|warn|log/.test(p.type)) say(`[${p.type}] ${p.args.map(a => a.value ?? a.description).join(' ')}`); else if (method === 'Runtime.exceptionThrown') say(`[exception] ${p.exceptionDetails.exception?.description || p.exceptionDetails.text}`); else if (method === 'Log.entryAdded' && p.entry.level === 'error' && !/404/.test(p.entry.text)) say(`[log] ${p.entry.text} ${p.entry.url || ''}`); };
/** A page in a browser of this machine. It belongs to the connection of this job: the browser closes it when the job ends, also when the job was killed. */
async function near() {
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${DOOR}/json/version`)).json(), ws = new WebSocket(webSocketDebuggerUrl), wait = {}; let n = 0, sessionId; await new Promise(r => (ws.onopen = r));
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait[m.id]?.(m.result || m.error); else tell(m.method, m.params); };
  const send = (method, params = {}) => new Promise(r => { wait[++n] = r; ws.send(JSON.stringify({ id: n, sessionId, method, params })); }), { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true }), { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })); return { send, close: () => ws.close() };
}
const { send, close } = FAR ? await limit(far(FAR, client, `http://127.0.0.1:${PAGE}`, tell, () => none('the far browser ended.')).catch(e => none(hidden(e.message, FAR))), 60) || none('the far browser gave no page in 60 s. Run it again.') : await near();
const js = async x => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) say(`[eval] ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`); return r.result?.value; };
const shut = async code => { await close(); process.exit(code); };
/** A page behind another tab gets no frames, and it would wait for them for ever. On: it counts as the page in front. Off, while it waits for its turn: it rests. */
const wake = async on => { await send('Emulation.setFocusEmulationEnabled', { enabled: on }); if (on) await send('Page.setWebLifecycleState', { state: 'active' }); }; ended = () => shut(1);
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable'); { const { windowId } = await send('Browser.getWindowForTarget'); if (windowId) await send('Browser.setWindowBounds', { windowId, bounds: { width: 1800, height: 1400 } }); } /* now and then a picture shows the window and not the page: a small window then stands in it several times, like tiles */ await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 }); await wake(true); let bad = 0, before = null;
/* A page at rest makes no frame, and then a picture can wait for minutes. A small change of the page while it has its place keeps the frames coming. */ setInterval(() => slot && send('Runtime.evaluate', { expression: `document.documentElement?.style.setProperty('--beat', ${Date.now() % 1e6})` }), 1500).unref();
for (let i = 1; i < args.length; i += 2) {
  if (i > 1 && !process.env.LIVE && line().length) { await wake(false); drop(slot); slot = null; await place(); ended = () => shut(1); await limit(wake(true), 20); } // others wait: each picture is one turn
  const from = Date.now(), now = new URLSearchParams(args[i + 1]), same = before && !process.env.LIVE && !now.has('tour') && ['ui', 'labels'].every(k => before.get(k) === now.get(k)); let ok = false; before = now;
  if (same) ok = await limit(js(`(async () => { const n = new URLSearchParams(${JSON.stringify(args[i + 1])}), wait = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60)))); for (const k of [...q.keys()]) if (!n.has(k) && k !== 'shot' && k !== 'px') q.delete(k); for (const [k, v] of n) q.set(k, v); if (n.get('style') && n.get('style') !== app.style.id) await restyle(n.get('style')); await setScene(n.get('scene'), n.get('arg') || ''); await wait(); return document.documentElement.dataset.failed !== '1'; })()`), 240); // the page is open: only its content changes
  else await send('Page.navigate', { url: `http://127.0.0.1:${PAGE}/index.html?${process.env.LIVE ? '' : 'shot=1&'}px=${process.env.PX || 8e5}&${args[i + 1]}` });
  for (let k = 0; k < 450 && !ok && !same; k++) { await sleep(100); ok = await js(`document.documentElement?.dataset.ready==='1'`); if (!ok && await js(`document.documentElement?.dataset.failed==='1'`)) break; }
  if (!ok) { console.log(`${args[i]}: NOT READY`); bad++; before = null; /* the next picture starts with a new page */ if (same) continue; /* the page still shows the last one */ } await sleep(+process.env.WAIT || 250);
  if (process.env.EVAL) { const v = await js(process.env.EVAL); if (v !== undefined) console.log(`${args[i]} eval: ${typeof v === 'string' ? v : JSON.stringify(v)}`); await sleep(300); }
  if (process.env.JS_ONLY) continue; const jpg = args[i].endsWith('.jpg'), file = jpg ? args[i] : `${args[i]}.png`, s = await send('Page.captureScreenshot', jpg ? { format: 'jpeg', quality: 70 } : { format: 'png' }); fs.writeFileSync(path.join(out, file), Buffer.from(s.data, 'base64')); console.log(`${file} ${((Date.now() - from) / 1000).toFixed(1)} s`);
}
await shut(bad ? 1 : 0);
