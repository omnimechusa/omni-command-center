const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const file = path.resolve(root, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
  if (!file.startsWith(root + path.sep)) {res.writeHead(403).end(); return;}
  try {
    const bytes = await fs.readFile(file);
    res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.html') ? 'text/html' : 'application/octet-stream');
    res.end(bytes);
  } catch {res.writeHead(404).end();}
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      const errors = []; page.on('pageerror', error => errors.push(error.message));
      await page.route('**/lib/msal-browser.min.js', route => route.fulfill({contentType: 'text/javascript', body: `
        window.__auth = {redirects:0, clears:0};
        window.msal = {InteractionRequiredAuthError: class extends Error {}, PublicClientApplication: class {
          constructor(config) { window.__auth.config = config; }
          async initialize() {}
          async handleRedirectPromise() { throw Object.assign(new Error('Previous return expired'), {errorCode:'state_not_found'}); }
          getAllAccounts() { return [{username:'stale@example.invalid'}]; }
          async loginRedirect(request) { window.__auth.redirects++; throw Object.assign(new Error('Previous interaction unfinished'), {errorCode:'interaction_in_progress'}); }
          async clearCache() { window.__auth.clears++; }
        }};` }));
      await page.goto(origin + '/index.html#state=expired');
      await page.locator('#signin').waitFor();
      assert.match(await page.locator('#view').innerText(), /previous sign-in expired/i);
      assert.equal(await page.evaluate(() => window.__auth.redirects), 0);
      assert.equal(await page.evaluate(() => window.__auth.config.auth.redirectUri), origin + '/');
      await page.locator('#signin').click();
      await page.getByRole('alert').filter({hasText:'previous sign-in did not finish'}).waitFor();
      assert.equal(await page.evaluate(() => window.__auth.redirects), 1);
      await page.locator('#signin').click();
      assert.equal(await page.evaluate(() => window.__auth.clears), 1);
      assert.deepEqual(errors, []);
      await page.close();
    }
    const page = await browser.newPage();
    await page.goto(origin + '/'); await page.locator('#signin').waitFor();
    assert.match(await page.locator('#view').innerText(), /Sign in with your Omni Microsoft account/);
    await page.close();
    console.log('PASS browser auth: desktop/mobile failed callback recovery, no automatic redirects, explicit stale-interaction retry, real MSAL startup');
  } finally {await browser.close(); server.close();}
})().catch(error => {console.error(error); server.close(); process.exitCode = 1;});
