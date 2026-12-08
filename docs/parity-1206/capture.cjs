const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const {chromium} = require('playwright');

const app = process.cwd();
const synced = path.join(os.homedir(), 'Omni Mechanical Inc', 'OmniMech - Documents');
const before = path.join(os.tmpdir(), 'omni-parity-baseline-1206');
const output = path.join(app, 'docs/parity-1206/private');
const mime = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png'};
const inside = (base, relative) => {
  const resolved = path.resolve(base, relative);
  if (!resolved.startsWith(base + path.sep)) throw new Error('Path outside test root');
  return resolved;
};
const json = (res, result) => { res.setHeader('Content-Type','application/json'); res.end(JSON.stringify(result)); };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method !== 'GET') return res.writeHead(405).end();
    if (url.pathname === '/_synced') {
      const file = inside(synced, url.searchParams.get('path'));
      const endpoint = url.searchParams.get('endpoint');
      if (endpoint === 'list') {
        const entries = await fs.readdir(file, {withFileTypes:true});
        return json(res, {value: entries.map(entry => ({
          name:entry.name, id:path.relative(synced,path.join(file,entry.name)).replaceAll(path.sep,'/'),
          folder:entry.isDirectory() ? {} : undefined, file: entry.isFile() ? {} : undefined
        }))});
      }
      if (endpoint === 'stat') {
        const stat = await fs.stat(file);
        return json(res, {name:path.basename(file),id:url.searchParams.get('path'),
                          folder:stat.isDirectory() ? {} : undefined,lastModifiedDateTime:stat.mtime.toISOString()});
      }
      return res.end(await fs.readFile(file));
    }
    const match = url.pathname.match(/^\/(before|after)\/(.*)$/);
    if (!match) return res.writeHead(404).end();
    const relative = decodeURIComponent(match[2] || 'index.html');
    const file = inside(relative === 'mock.js' || match[1] === 'after' ? app : before, relative);
    res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    res.end(await fs.readFile(file));
  } catch (_) {
    res.writeHead(404).end();
  }
});

(async () => {
  await fs.mkdir(output, {recursive:true});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  try {
    const all = await Promise.all(['before','after'].flatMap(version => [390,1280].map(async width => {
      const page = await browser.newPage({viewport:{width,height:844}});
      await page.route('**/*', route => {
        const url = route.request().url();
        return url.startsWith(origin + '/') || url.startsWith('blob:') || url.startsWith('data:') ? route.continue() : route.abort();
      });
      await page.goto(origin + '/' + version + '/?demo');
      await page.waitForFunction(() => typeof window.MOCK?.graph === 'function');
      await page.waitForTimeout(1500);
      const routes = await page.evaluate(() => Object.entries(TABS).flatMap(([tab]) => subsOf(tab).map(([sub]) => [tab, sub])));
      const summary = [];
      for (const [tab, sub] of routes) {
        await page.evaluate(async ([tab,sub]) => {
          cur.tab=tab;
          cur.sub[tab]=sub;
          await render();
        }, [tab,sub]);
        await page.waitForTimeout(tab === 'tools' || sub === 'log' || sub === 'permitdesk' || (tab === 'sales' && sub === 'act') ? 350 : 60);
        const outcome = await page.evaluate(() => {
          const host = document.querySelector('#view [data-ccview]');
          const shadow = host?.shadowRoot;
          const frame = document.querySelector('#view iframe#toolframe');
          return {error:!!document.querySelector('#view > .err'),errorText:document.querySelector('#view > .err')?.textContent,loading:!!document.querySelector('#view .loading'),
                  embedded:!!shadow || !!frame?.contentDocument?.body?.children.length,priceState:frame?.contentWindow?.__PX?.src || null,
                  toolSource:frame?.contentDocument?.getElementById('pxsrc')?.textContent?.startsWith('Prices: SharePoint') || false,
                  pipe:frame?.contentWindow && cur.tab === "tools" && sub() === "pipe" ? {config:frame.contentWindow.eval("typeof CFG !== 'undefined' && CFG"),error:frame.contentWindow.eval("typeof DBERR !== 'undefined' ? DBERR : null"),runs:frame.contentWindow.eval("typeof RUNS !== 'undefined' ? RUNS.length : null"),prices:frame.contentWindow.eval("typeof OV !== 'undefined' ? Object.keys(OV).length : null")} : null,
                  logRows:shadow?.querySelectorAll('#list details').length ?? null};
        });
        await page.screenshot({path:path.join(output, [version,width,tab,sub].join('-')+'.png'),timeout:10000});
        if (version === 'after' && tab === 'sales' && sub === 'act') {
          await page.waitForFunction(() => !!document.querySelector('#toolframe')?.contentWindow?.OmniPermits, {timeout:5000});
          outcome.proposalPermitSource = true;
        }
        if (version === 'after' && tab === 'marketing' && sub === 'content') {
          await page.getByRole('button',{name:'Open full Content Queue'}).click();
          const content = page.locator('[data-ccview="content"]');
          await content.locator('#list .ticket').first().waitFor({timeout:5000});
          for (const key of ['queue','health','sys']) {
            await content.locator('button.tab[data-tab="'+key+'"]').click();
            await page.screenshot({path:path.join(output, [version,width,'content',key].join('-')+'.png')});
          }
          outcome.artifactContent = true;
          await page.getByRole('button',{name:'Back to queue summary'}).click();
        }
        if (version === 'after' && tab === 'wrap' && await page.locator('[data-wrap-row11]').count()) {
          const table = page.locator('[data-wrap-table11]').first();
          const count = await table.locator('[data-wrap-row11]').count();
          await table.locator('[data-wrap-filter11]').fill('__omni_no_such_row_11__');
          if (await table.locator('[data-wrap-row11]:visible').count()) throw new Error('Wrap filter did not hide unmatched rows');
          await table.locator('[data-wrap-filter11]').fill('');
          if (await table.locator('[data-wrap-row11]:visible').count() !== count) throw new Error('Wrap filter lost rows');
          await page.locator('[data-x="wrapSort11"]').first().click();
          outcome.wrapFilterSort = true;
          outcome.wrapRows = count;
        }
        summary.push({tab,sub,...outcome});
      }
      await page.close();
      return {version,width,routes:summary};
    })));
    await fs.writeFile(path.join(output,'route-results.json'),JSON.stringify(all,null,2));
    console.log(JSON.stringify(all.map(run => ({version:run.version,width:run.width,routes:run.routes.length,
      errors:run.routes.filter(route => route.error || route.loading).length,
      qbo:run.routes.find(route => route.tab === 'finance' && route.sub === 'log'),
      tools:run.routes.filter(route => route.tab === 'tools' && ['duct','elec','plumb','pipe','permits','hpwh'].includes(route.sub))
    }))));
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
