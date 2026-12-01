import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {beforeEach, describe, expect, it, vi} from 'vitest';

const html = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf8');
const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));

async function loadPage(search = '', saved = null){
    vi.resetModules();
    localStorage.clear();
    if(saved) localStorage.setItem('lipsum-web', JSON.stringify(saved));
    history.replaceState(null, '', '/' + search);
    document.body.innerHTML = body;
    const writes = [];
    Object.defineProperty(navigator, 'clipboard', {
        value: {writeText: async text => writes.push(text)}, configurable: true,
    });
    await import('../src/web/main.js');
    return {writes, $: s => document.querySelector(s)};
}

const outputText = () => document.querySelector('[data-output]').textContent;
const click = el => el.dispatchEvent(new MouseEvent('click', {bubbles: true}));

describe('web page', () => {
    beforeEach(() => {
        delete window.Lipsum;
    });

    it('renders 5 words by default and keeps the URL clean', async() => {
        const {$} = await loadPage();
        expect(outputText().split(' ')).toHaveLength(5);
        expect(location.search).toBe('');
        expect($('[data-count-words]').textContent).toBe('5');
    });

    it('restores settings from the URL', async() => {
        const {$} = await loadPage('?type=character&n=120&format=html');
        expect($('[data-type="character"]').getAttribute('aria-checked')).toBe('true');
        expect($('[data-number]').value).toBe('120');
        expect(outputText()).toMatch(/^<p>.*<\/p>$/);
        expect($('[data-count-chars]').textContent).toBe('120');
    });

    it('presets switch to characters with the exact length', async() => {
        const {$} = await loadPage();
        click($('[data-preset="155"]'));
        expect(outputText()).toHaveLength(155);
        expect(location.search).toBe('?type=character&n=155');
        expect($('[data-preset="155"]').classList.contains('is-active')).toBe(true);
    });

    it('changing the format keeps the same text', async() => {
        const {$} = await loadPage('?type=list&n=3');
        const before = outputText();
        click($('[data-format="md"]'));
        const md = outputText();
        expect(md.split('\n')).toHaveLength(3);
        expect(md.startsWith('- ')).toBe(true);
        click($('[data-format="text"]'));
        expect(outputText()).toBe(before);
        expect(md.replace(/^- /gm, '')).toBe(before);
    });

    it('copies the formatted output and a link with the settings', async() => {
        const {$, writes} = await loadPage('?type=paragraph&n=2&format=json');
        click($('[data-copy]'));
        await new Promise(r => setTimeout(r, 0));
        expect(JSON.parse(writes[0])).toHaveLength(2);
        click($('[data-copy-link]'));
        await new Promise(r => setTimeout(r, 0));
        expect(writes[1]).toBe(`${location.origin}/?type=paragraph&format=json`); // n=2 is the default
    });

    it('typed numbers are clamped to the type range', async() => {
        const {$} = await loadPage('?type=sentence');
        const number = $('[data-number]');
        number.value = '400';
        number.dispatchEvent(new Event('change'));
        expect(number.value).toBe('15');
        expect(outputText().split('. ')).toHaveLength(15);
    });

    it('slug copy only works for words', async() => {
        const {$} = await loadPage('?type=sentence');
        expect($('[data-copy-slug]').disabled).toBe(true);
        click($('[data-type="word"]'));
        expect($('[data-copy-slug]').disabled).toBe(false);
    });

    it('shows no consent banner and no cookie link without a GA id', async() => {
        const {$} = await loadPage();
        expect($('[data-consent-banner]').hidden).toBe(true);
        expect($('[data-cookie-settings]').hidden).toBe(true);
        expect(window.dataLayer).toBeUndefined();
    });
});
