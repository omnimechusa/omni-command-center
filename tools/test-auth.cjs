const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('app.js', 'utf8');
const auth = source.split('/* ---------------- auth ---------------- */')[1].split('/* ---------------- graph ---------------- */')[0];
class InteractionRequiredAuthError extends Error {}
function fixture(options = {}) {
  const state = {redirects: 0, clears: 0, active: null, reads: 0, screens: []};
  const pca = {
    initialize: async () => {},
    handleRedirectPromise: async () => { if (options.returnError) throw options.returnError; return options.result || null; },
    getActiveAccount: () => options.active || null,
    getAllAccounts: () => options.accounts || [],
    setActiveAccount: account => { state.active = account; },
    ssoSilent: async request => { state.silent=request.loginHint; return options.silentResult||null; },
    acquireTokenSilent: async () => { if (options.tokenError) throw options.tokenError; return {accessToken: 'test-only'}; },
    acquireTokenRedirect: async () => { state.redirects++; },
    loginRedirect: async request => { state.redirects++; state.request = request; if (options.loginError) throw options.loginError; },
    clearCache: async () => { state.clears++; }
  };
  const session=new Map();
  const persisted=options.persisted||new Map();
  const ctx = {CCAuth23:require('../lib/auth23.js'),CCOwner22:{backup:()=>false},sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)},window: {msal: {PublicClientApplication: function(config) {state.config = config; return pca;}, InteractionRequiredAuthError}},
    C: {clientId: 'test-client', tenant: 'example.invalid', paths: {boards: 'boards'}}, DEMO: false,
    SCOPES: ['User.Read'], location: {origin: 'https://example.invalid', pathname: options.path || '/omni-command-center/', search:options.search||''},
    store: {get: k => persisted.get(k)||'', set:(k,v)=>persisted.set(k,v)}, $: () => null, mem: {}, CCProfiles: {set: () => {}, profile: null},
    spJSON: async () => { state.reads++; return null; },
    signInScreen: error => state.screens.push(error)};
  vm.createContext(ctx); vm.runInContext(auth, ctx);
  return {state, run: code => vm.runInContext(code, ctx), ctx};
}
(async () => {
  for (const path of ['/omni-command-center/','/omni-command-center/index.html','/omni-command-center/next/','/omni-command-center/next/index.html']) {
    const f = fixture({path}); await f.run('initAuth()');
    assert.equal(f.state.config.auth.redirectUri, 'https://example.invalid/omni-command-center/');
  }
  const old = {username: 'old@example.invalid'}, current = {username: 'current@example.invalid'};
  let f = fixture({accounts: [old], active: current}); await f.run('initAuth()'); assert.equal(f.state.active, current);
  f = fixture({accounts: [old], result: {account: current}}); await f.run('initAuth()'); assert.equal(f.state.active, current);
  const returning={username:'sample@omnimechusa.com'},persisted=new Map();
  f=fixture({accounts:[returning],persisted}); await f.run('initAuth()');
  f=fixture({persisted,silentResult:{account:returning}}); await f.run('initAuth()');
  assert.equal(f.state.silent,returning.username);assert.equal(f.state.active,returning);
  f=fixture({persisted,search:'?signedout=1',accounts:[returning]}); await f.run('initAuth()');
  assert.equal(f.state.silent,undefined);assert.equal(f.state.active,null);
  f = fixture({accounts: [old], returnError: Object.assign(new Error('Return failed'), {errorCode: 'state_not_found'})});
  await assert.rejects(f.run('initAuth()'), /Return failed/); assert.equal(f.state.reads, 0); assert.equal(f.state.redirects, 0);
  f = fixture({tokenError: new Error('Network unavailable')}); await f.run('initAuth()');
  await assert.rejects(f.run('token()'), /Network unavailable/); assert.equal(f.state.redirects, 0);
  f = fixture({tokenError: Object.assign(new InteractionRequiredAuthError('Sign-in expired'),{errorCode:'interaction_required'})}); await f.run('initAuth()');
  await assert.rejects(f.run('token()'), error => error.redirectPending23 === true);
  for (let i = 0; i < 4; i++) await assert.rejects(f.run('token()'), error => error.needsSignIn === true);
  assert.equal(f.state.redirects, 1, 'one consent redirect per scope set; repeated reads cannot loop');
  await f.run('window.CCSignIn()'); assert.equal(f.state.redirects, 2); assert.equal(f.state.request.prompt,'select_account'); assert.equal(f.state.clears, 0);
  f = fixture({loginError: Object.assign(new Error('Unfinished sign-in'), {errorCode: 'interaction_in_progress'})});
  await f.run('initAuth()'); await f.run('window.CCSignIn()'); assert.equal(f.state.screens.length, 1);
  await f.run('window.CCSignIn()'); assert.equal(f.state.clears, 1, 'explicit retry clears only this app cache');
  console.log('PASS auth: canonical return URLs, active account selection, failed-return isolation, no automatic redirect loops, explicit recovery');
})().catch(error => { console.error(error); process.exitCode = 1; });
