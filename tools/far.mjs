// One page in a browser on another machine: a Playwright server whose Chromium draws on a graphics card. tools/cam.mjs uses it when GPU_BROWSER_WS holds the address of the server.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const EVENTS = ['Runtime.consoleAPICalled', 'Runtime.exceptionThrown', 'Log.entryAdded'];
/** The far browser cannot reach this machine: each request of the page for the site comes back through the connection, and the file server answers it here. A text goes as text, because base64 makes it a half larger on its way. */
export async function answer(route) {
  try { const a = await fetch(route.request().url()), type = a.headers.get('content-type') ?? undefined; await route.fulfill({ status: a.status, contentType: type, body: /^text|json|svg/.test(type) ? await a.text() : Buffer.from(await a.arrayBuffer()) }); } catch { await route.abort().catch(() => {}); }
}
/** client: the folder of playwright-core, of the release of the server. tell(method, params) gets the messages of the page, and gone() is called when the browser ends. The page answers to send(), in the words of the DevTools protocol like a page of a local browser. */
export async function far(address, client, site, tell, gone) {
  const { chromium } = await import(pathToFileURL(path.join(client, 'index.mjs')).href), browser = await chromium.connect(address, { timeout: 20000 }); browser.on('disconnected', gone);
  const context = await browser.newContext({ viewport: null }); await context.route(`${site}/**`, answer);
  const page = await context.newPage(), devtools = await context.newCDPSession(page); for (const e of EVENTS) devtools.on(e, p => tell(e, p));
  // Only a visitor who does something can start a sound. The local browsers have an option against that, and here each code counts as such a visitor.
  return { send: (method, params) => devtools.send(method, method === 'Runtime.evaluate' ? { ...params, userGesture: true } : params).catch(e => ({ fault: e.message })), close: () => { browser.off('disconnected', gone); return browser.close(); } };
}
/** A message of Playwright without its log and without the path in the address, which is a password. */
export const hidden = (text, address) => text.split('Call log')[0].trim().replaceAll(address.split('/').pop() || address, '...');
