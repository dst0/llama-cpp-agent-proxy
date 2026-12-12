import test from 'node:test';
import assert from 'node:assert';
import { spawn } from 'node:child_process';
import { waitForProxyReady } from './helpers.js';

test('waitForProxyReady resolves only once the process reports listening, however late', async () => {
    const child = spawn(process.execPath, ['-e', "setTimeout(() => console.log('[Proxy] Listening on 0.0.0.0:1'), 1500); setTimeout(() => {}, 20000)"]);
    const started = Date.now();
    try {
        await waitForProxyReady(child);
        assert.ok(Date.now() - started >= 1400, 'must not resolve before the ready line');
    } finally {
        child.kill('SIGKILL');
    }
});

test('waitForProxyReady rejects promptly when the process exits before listening', async () => {
    const child = spawn(process.execPath, ['-e', "console.log('boom'); process.exit(3)"]);
    await assert.rejects(waitForProxyReady(child), /exited before listening \(code=3.*boom/s);
});

test('waitForProxyReady kills and rejects a wedged process after the safety backstop', async () => {
    const child = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 20000)']);
    await assert.rejects(waitForProxyReady(child, { safetyMs: 300 }), /did not report listening within 300ms/);
});
