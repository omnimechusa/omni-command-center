'use strict';
// Explicit writer adapter. No global Node preload or task changes.
// All policy decisions use the same Python shared module; bytes are untouched.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');

function createGuard(job, options = {}) {
  const runId = options.runId || crypto.randomUUID();
  const python = options.python || 'python';
  const modulePath = options.modulePath || path.join(__dirname, 'synced_io_guard.py');
  let bytes = 0, newFiles = new Set();
  function call(action, value) {
    const args = ['-B', modulePath, action, '--job', job, '--run-id', runId, '--redirect-artifacts'];
    for (const root of options.syncRoots || []) args.push('--sync-root', root);
    if(options.localRoot) args.push('--local-root', options.localRoot);
    const p = cp.spawnSync(python, args, {
      input: JSON.stringify(value), encoding: 'utf8', windowsHide: true, timeout: 15000,
      maxBuffer: 1024 * 1024,
    });
    if (p.error || p.status !== 0) throw new Error('synced_io_guard: ' + (p.stderr || p.error?.message || 'check failed'));
    return JSON.parse(p.stdout);
  }
  function record(destination, amount, fresh) {
    bytes += amount;
    if (fresh) newFiles.add(path.resolve(destination).toLowerCase());
    return call('record', {destination, bytes, newFiles: newFiles.size});
  }
  function check(destination, source) { return call('check', {destination, source}).destination; }
  function writeFileSync(destination, data, settings) {
    const actual = check(destination), fresh = !fs.existsSync(actual);
    fs.writeFileSync(actual, data, settings);
    record(actual, fs.statSync(actual).size, fresh);
    return actual;
  }
  function copyFileSync(source, destination, flags) {
    const actual = check(destination, source), fresh = !fs.existsSync(actual);
    fs.copyFileSync(source, actual, flags);
    record(actual, fs.statSync(actual).size, fresh);
    return actual;
  }
  // Preflight EVERY member before any destination directory is created.
  function copyTreeSync(source, destination) {
    const plan = [];
    function walk(src, dst) {
      const actual = check(dst, src);
      const stat = fs.lstatSync(src);
      if (stat.isSymbolicLink()) throw new Error('Explicit symlink integration required');
      plan.push({src, dst: actual, directory: stat.isDirectory()});
      if (stat.isDirectory()) for (const name of fs.readdirSync(src)) walk(path.join(src,name),path.join(actual,name));
    }
    walk(source,destination);
    for (const item of plan) {
      if (item.directory) fs.mkdirSync(item.dst,{recursive:true});
      else copyFileSync(item.src,item.dst);
    }
  }
  return {job, runId, check, record, writeFileSync, copyFileSync, copyTreeSync};
}
module.exports = {createGuard};
