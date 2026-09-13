const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../static/js/script.js'), 'utf8');
const sponsorSource = source.slice(0, source.indexOf("var tc = document.getElementsByClassName"));

function setup(payment) {
    const attributes = new Map();
    const tip = { textContent: 'Sponsor' };
    const button = {
        querySelector: () => tip,
        setAttribute: (name, value) => attributes.set(name, value),
        removeAttribute: name => attributes.delete(name),
        focus() { this.focused = true; }
    };
    const scripts = [], prompts = [];
    const window = { prompt: (...args) => prompts.push(args) };
    if (payment) window.DePayWidgets = { Payment: payment };
    const context = vm.createContext({
        window, console: { log() {} }, setTimeout, clearTimeout,
        document: {
            addEventListener() {}, querySelectorAll: () => [],
            getElementById: () => button,
            createElement: () => ({ remove() {} }),
            head: { appendChild: script => scripts.push(script) }
        }
    });
    vm.runInContext(sponsorSource, context);
    return { context, window, button, attributes, tip, scripts, prompts };
}

test('unmanaged checkout sends donations to the verified Base receiver without fee configuration', async () => {
    let config;
    const app = setup(async value => { config = value; return { unmount() {} }; });
    await app.context.popWallet();
    assert.equal(config.accept.length, 1);
    assert.equal(config.accept[0].blockchain, 'base');
    assert.equal(config.accept[0].receiver, '0xbf5676418fc5eb3a1bb0b8b9104d3b30d57419a6');
    assert.equal(config.accept[0].token.toLowerCase(), '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913');
    for (const key of ['integration', 'link', 'fee', 'fee2', 'protocolFee']) {
        assert.equal(key in config, false);
        assert.equal(key in config.accept[0], false);
    }
    assert.ok(config.amount.start >= config.amount.min);
    assert.equal(app.attributes.has('aria-busy'), false);
});

test('rapid clicks mount once; closing restores focus and allows reopening', async () => {
    let calls = 0, close;
    const app = setup(async config => { calls++; close = config.closed; return {}; });
    await Promise.all([app.context.popWallet(), app.context.popWallet()]);
    assert.equal(calls, 1);
    close();
    assert.equal(app.button.focused, true);
    await app.context.popWallet();
    assert.equal(calls, 2);
});

test('load failure offers a clearly labelled Base address and allows retry', async () => {
    const app = setup();
    const first = app.context.popWallet();
    assert.equal(app.scripts.length, 1);
    assert.equal(app.tip.textContent, 'Loading…');
    app.scripts[0].onerror();
    await first;
    assert.equal(app.prompts.length, 1);
    assert.match(app.prompts[0][0], /Network: Base\nToken: USDC/);
    assert.equal(app.prompts[0][1], '0xbf5676418fc5eb3a1bb0b8b9104d3b30d57419a6');
    assert.equal(app.attributes.has('aria-busy'), false);
    const retry = app.context.popWallet();
    assert.equal(app.scripts.length, 2);
    app.window.DePayWidgets = { Payment: async () => ({}) };
    app.scripts[1].onload();
    await retry;
    assert.equal(app.prompts.length, 1);
});

test('widget initialization failure cannot be mistaken for a successful checkout', async () => {
    const app = setup(async () => undefined);
    await app.context.popWallet();
    assert.equal(app.prompts.length, 1);
    assert.equal(app.tip.textContent, 'Sponsor');
    await app.context.popWallet();
    assert.equal(app.prompts.length, 2);
});
