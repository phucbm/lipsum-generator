import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {afterEach, describe, expect, it, vi} from 'vitest';

const html = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf8');
const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));

async function loadWithGa(consent = null){
    vi.resetModules();
    vi.stubEnv('VITE_GA_ID', 'G-TEST123');
    delete window.Lipsum;
    delete window.dataLayer;
    delete window.gtag;
    localStorage.clear();
    if(consent) localStorage.setItem('lipsum-consent', consent);
    history.replaceState(null, '', '/');
    document.head.querySelectorAll('script').forEach(s => s.remove());
    document.body.innerHTML = body;
    Object.defineProperty(navigator, 'clipboard', {value: {writeText: async() => {}}, configurable: true});
    await import('../src/web/main.js');
    const calls = () => window.dataLayer.map(args => [...args]);
    return {calls, $: s => document.querySelector(s)};
}

const click = el => el.dispatchEvent(new MouseEvent('click', {bubbles: true}));

describe('GA4 with consent mode', () => {
    afterEach(() => vi.unstubAllEnvs());

    it('starts denied, shows the banner, loads gtag.js after load', async() => {
        const {calls, $} = await loadWithGa();
        expect(calls()[0]).toEqual(['consent', 'default', {
            analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
        }]);
        expect(calls()).toContainEqual(['config', 'G-TEST123']);
        expect($('[data-consent-banner]').hidden).toBe(false);
        expect($('[data-cookie-settings]').hidden).toBe(false);
        await new Promise(r => setTimeout(r, 5));
        expect(document.head.querySelector('script[src*="googletagmanager.com/gtag/js?id=G-TEST123"]')).not.toBeNull();
    });

    it('Accept grants analytics storage only and hides the banner', async() => {
        const {calls, $} = await loadWithGa();
        click($('[data-consent-accept]'));
        expect(calls()).toContainEqual(['consent', 'update', {analytics_storage: 'granted'}]);
        expect(localStorage.getItem('lipsum-consent')).toBe('granted');
        expect($('[data-consent-banner]').hidden).toBe(true);
    });

    it('Decline keeps it denied and removes _ga cookies', async() => {
        document.cookie = '_ga=GA1.1.123; path=/';
        const {calls, $} = await loadWithGa();
        click($('[data-consent-decline]'));
        expect(calls()).toContainEqual(['consent', 'update', {analytics_storage: 'denied'}]);
        expect(document.cookie).not.toMatch(/_ga=/);
    });

    it('remembers the choice: no banner on the next visit', async() => {
        const {calls, $} = await loadWithGa('granted');
        expect(calls()[0][2].analytics_storage).toBe('granted');
        expect($('[data-consent-banner]').hidden).toBe(true);
    });

    it('events carry settings only, never the generated text', async() => {
        const {calls, $} = await loadWithGa();
        click($('[data-preset="60"]'));
        click($('[data-copy]'));
        await new Promise(r => setTimeout(r, 0));
        const events = calls().filter(c => c[0] === 'event');
        expect(events).toContainEqual(['event', 'preset_click', {preset: 'Headline', quantity: 60}]);
        expect(events).toContainEqual(['event', 'copy_text', {type: 'character', quantity: 60, format: 'text'}]);
        const text = $('[data-output]').textContent;
        expect(JSON.stringify(events)).not.toContain(text.slice(0, 10));
    });
});
