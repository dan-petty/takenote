// The far browser without a cluster and without a browser: a small program stands in for kubectl, and a small module for playwright-core.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import http from 'node:http'; import net from 'node:net'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const tools = path.dirname(fileURLToPath(import.meta.url)), sleep = t => new Promise(r => setTimeout(r, t)), SECRET = 'path-that-is-a-password';
const until = async f => { for (let i = 0; i < 1200; i++) { if (f()) return; await sleep(50); } assert.fail(`it did not come: ${f}`); };
/** A folder of its own for the locks, the cache and the programs. */
const place = (t, end) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'takenote-far-')); t.after(() => { end?.(dir); fs.rmSync(dir, { recursive: true, force: true }); }); return dir; };
const start = (dir, env, ...command) => { const p = spawn(command[0], command.slice(1), { env: { ...process.env, TMPDIR: dir, XDG_CACHE_HOME: dir, PATH: `${dir}:${process.env.PATH}`, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); p.text = ''; for (const s of [p.stdout, p.stderr]) s.on('data', d => { p.text += d; }); p.end = new Promise(r => p.on('close', r)); return p; };

/** A cluster with one deployment: the file "count" holds its replicas, the file "door" the process of the port-forward. */
const cluster = (t, count, env) => {
  const dir = place(t), at = f => path.join(dir, f); fs.writeFileSync(at('count'), String(count));
  fs.writeFileSync(at('kubectl'), `#!/usr/bin/env bash
[ "$1 $2" = '-n some-space' ] || exit 9; shift 2
case "$*" in
  *replicas}*) cat '${at('count')}' ;; *image}*) echo 'example.com/playwright:v1.66.1-noble@sha256:0a' ;; 'scale deploy/'*' --replicas='*) echo -n "\${3#*=}" >'${at('count')}' ;;
  logs*) echo 'ws://0.0.0.0:3000/${SECRET}' ;; port-forward*) echo 'Forwarding from 127.0.0.1:4321 -> 3000'; echo -n $$ >'${at('door')}'; exec sleep 60 ;; rollout*) ;; *) exit 9 ;;
esac`, { mode: 0o755 });
  return { read: f => (fs.existsSync(at(f)) ? fs.readFileSync(at(f), 'utf8') : ''), at, run: (...command) => start(dir, { SHOT_BROWSER: 'some-space/one', ...env }, path.join(tools, 'far.sh'), ...command) };
};
const lives = pid => { try { process.kill(+pid, 0); return true; } catch { return false; } };

test('far.sh starts the browser for a command, stops it, and keeps the exit code', async t => {
  const c = cluster(t, 0), p = c.run('sh', '-c', `cat '${c.at('count')}' >'${c.at('during')}'; echo "$GPU_BROWSER_WS $GPU_BROWSER_RELEASE" >'${c.at('given')}'; exit 7`);
  assert.equal(await p.end, 7, p.text); assert.equal(c.read('during'), '1'); assert.equal(c.read('given'), `ws://127.0.0.1:4321/${SECRET} 1.66.1\n`); assert.equal(c.read('count'), '0'); assert.ok(!lives(c.read('door')), 'the port-forward still runs'); assert.ok(!p.text.includes(SECRET), p.text);
});
test('the last of two jobs stops the browser, and a signal ends the command too', async t => {
  const c = cluster(t, 0), wait = f => ['sh', '-c', `echo -n $$ >'${c.at(f)}'; exec sleep 60`], a = c.run(...wait('a')), b = c.run(...wait('b')); await until(() => c.read('a') && c.read('b'));
  a.kill('SIGTERM'); assert.equal(await a.end, 143, a.text); assert.ok(!lives(c.read('a')), 'the command still runs'); assert.equal(c.read('count'), '1', 'the other job lost its browser');
  b.kill('SIGINT'); assert.equal(await b.end, 130, b.text); assert.ok(!lives(c.read('b'))); assert.equal(c.read('count'), '0');
});
test('a program that a command leaves behind does not keep the next job', async t => {
  const c = cluster(t, 0), a = c.run('sh', '-c', `sleep 60 >/dev/null 2>&1 & echo -n $! >'${c.at('left')}'`); assert.equal(await a.end, 0, a.text);
  const b = c.run('true'); assert.equal(await b.end, 0, b.text); assert.ok(lives(c.read('left')), 'the next job waited for it'); process.kill(+c.read('left')); assert.equal(c.read('count'), '0');
});
test('a job in one browser does not keep another one', async t => {
  const one = cluster(t, 0), two = cluster(t, 0, { SHOT_BROWSER: 'some-space/two', TMPDIR: one.at('') }), b = two.run('sleep', '60'); await until(() => two.read('count') === '1');
  const a = one.run('true'); assert.equal(await a.end, 0, a.text); assert.equal(one.read('count'), '0', a.text); b.kill('SIGTERM'); await b.end; assert.equal(two.read('count'), '0', b.text);
});
test('far.sh does not stop a browser that ran before', async t => { const c = cluster(t, 1), p = c.run('true'); assert.equal(await p.end, 0, p.text); assert.equal(c.read('count'), '1'); });

/** cam.mjs with a client that keeps what the page got. The scene "nothing" fails. */
const camera = async t => {
  const servers = dir => { const locks = path.join(dir, 'takenote-cam'); for (const f of fs.readdirSync(locks).filter(f => f.startsWith('server-'))) { const pid = fs.readFileSync(path.join(locks, f), 'utf8'); if (lives(pid)) process.kill(+pid); } };
  const dir = place(t, servers), three = /three@[0-9.]+/.exec(fs.readFileSync(path.join(tools, '../index.html'), 'utf8'))[0], port = await new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); }), locks = path.join(dir, 'takenote-cam'); fs.mkdirSync(locks);
  for (const what of [three, 'playwright-core@1.66.1']) { fs.mkdirSync(path.join(dir, 'takenote', what), { recursive: true }); fs.writeFileSync(path.join(dir, 'takenote', what, 'package.json'), '{}'); }
  fs.writeFileSync(path.join(dir, 'takenote/playwright-core@1.66.1/index.mjs'), `let answer, page = ''; const on = {}, send = async (method, p) => {
  if (method === 'Page.navigate') { page = p.url; for (const url of [page, new URL('assets/periods.jpg', page).href]) await answer({ request: () => ({ url: () => url }), fulfill: a => on['Runtime.consoleAPICalled']({ type: 'log', args: [{ value: [a.status, a.contentType, typeof a.body, a.body.includes('/vendor/three/')].join(' ') }] }) }); }
  if (method === 'Page.captureScreenshot') return { data: Buffer.from(p.format).toString('base64') };
  return { result: { value: p?.expression === 'app.what' ? 'the answer' : /ready|setScene/.test(p?.expression) ? !page.includes('nothing') : /failed/.test(p?.expression) ? page.includes('nothing') : undefined } };
}; export const chromium = { connect: async address => { if (!address.endsWith('${SECRET}')) throw new Error('nobody at ' + address); return { on() {}, off() {}, close: async () => {}, newContext: async () => ({ route: async (_, f) => { answer = f; }, newPage: async () => ({}), newCDPSession: async () => ({ on: (e, f) => { on[e] = f; }, send }) }) }; } };`);
  return { port, files: start => fs.readdirSync(locks).filter(f => f.startsWith(start)), take: n => { for (const i of n) fs.writeFileSync(path.join(locks, `slot-${i}`), String(process.pid)); }, read: f => fs.readFileSync(path.join(dir, 'out', f), 'utf8'), run: (env, ...pictures) => start(dir, { CAM_PAGE: port, EVAL: '', JS_ONLY: '', LIVE: '', GPU_BROWSER_RELEASE: '', GPU_BROWSER_WS: `ws://127.0.0.1:1/${SECRET}`, ...env }, process.execPath, path.join(tools, 'cam.mjs'), path.join(dir, 'out'), ...pictures) };
};
test('cam.mjs takes pictures in the far browser while all places of the local ones are full', async t => {
  const c = await camera(t); c.take([0, 1, 2, 3]); const p = c.run({ EVAL: 'app.what' }, 'one', 'scene=field', 'two.jpg', 'scene=workshop'); assert.equal(await p.end, 0, p.text); assert.equal(c.read('one.png'), 'png'); assert.equal(c.read('two.jpg'), 'jpeg'); assert.match(p.text, /two\.jpg eval: the answer/);
  assert.match(p.text, /\[log\] 200 text\/html string true/, 'the page of this folder, with the local three.js'); assert.match(p.text, /\[log\] 200 image\/jpeg object false/);
  const bad = c.run({}, 'three', 'scene=nothing'); assert.equal(await bad.end, 1, bad.text); assert.match(bad.text, /three: NOT READY/);
});
test('the far browser has four places, and its address is not in a message', async t => {
  const c = await camera(t), lost = c.run({ GPU_BROWSER_WS: 'ws://127.0.0.1:1/another-password' }, 'one', 'scene=field'); assert.equal(await lost.end, 1, lost.text); assert.match(lost.text, /NO PICTURE: nobody at/); assert.ok(!lost.text.includes('another-password'), lost.text);
  c.take([4, 5, 6, 7]); const p = c.run({}, 'one', 'scene=field'); await until(() => c.files('wait-').length); p.kill('SIGTERM'); assert.equal(await p.end, 1, p.text); assert.match(p.text, /still waits for a place/);
});
test('a file server that is slow is not started a second time', async t => {
  const c = await camera(t); let first = true; const slow = http.createServer((_, s) => { setTimeout(() => s.writeHead(200, { 'content-type': 'text/html', 'x-folder': encodeURIComponent(path.resolve(tools, '..')) }).end('slow'), first ? 2000 : 0); first = false; }); t.after(() => slow.close()); await new Promise(r => slow.listen(c.port, '127.0.0.1', r));
  const p = c.run({}, 'one', 'scene=field'); assert.equal(await p.end, 0, p.text); assert.deepEqual(c.files('server-'), []);
});
