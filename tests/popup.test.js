import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {JSDOM} from 'jsdom';
import {describe, expect, it} from 'vitest';

const root = resolve(import.meta.dirname, '..');

/**
 * Load the real index.html and run its plain <script>s, in order, the way a browser does.
 */
async function loadPopup(storage = null){
    // inline each <script src> so scripts share globals like real <script> tags (only local files)
    const html = readFileSync(resolve(root, 'index.html'), 'utf8')
        .replace(/<script src="([^"]+)"><\/script>/g, (_, src) =>
            `<script>${readFileSync(resolve(root, src), 'utf8').replace(/<\/script>/g, '<\\/script>')}</script>`);
    const dom = new JSDOM(html, {
        url: 'https://lipsum.test/', runScripts: 'dangerously', pretendToBeVisual: true,
        beforeParse(window){
            if(storage) window.localStorage.setItem('lipsum-generator', JSON.stringify(storage));
        }
    });
    await new Promise(done => dom.window.addEventListener('load', done));
    return dom.window;
}

const output = window => window.document.querySelector('[data-output]').textContent;

describe('popup / web page', () => {
    it('has a Character tab that outputs exactly the chosen number of characters', async() => {
        const window = await loadPopup();
        const {document} = window;
        document.querySelector('[data-type="character"]').click();
        expect(output(window)).toHaveLength(100); // default
        expect(document.querySelector('[data-output-length]').textContent).toBe('100');

        const number = document.querySelector('[data-quantity-number]');
        expect(number.max).toBe('1000');
        number.value = '87';
        number.dispatchEvent(new window.Event('input'));
        expect(output(window)).toHaveLength(87);
        expect(document.querySelector('input[data-quantity]').value).toBe('87');
    });

    it('clamps out-of-range numbers on change', async() => {
        const window = await loadPopup();
        const {document} = window;
        document.querySelector('[data-type="character"]').click();
        const number = document.querySelector('[data-quantity-number]');
        number.value = '5000';
        number.dispatchEvent(new window.Event('change'));
        expect(number.value).toBe('1000');
        expect(output(window)).toHaveLength(1000);
    });

    it('keeps settings saved by v4.0.0 (no character entry) working', async() => {
        const window = await loadPopup({
            type: 'sentence', rangeQuantity: {word: 7, sentence: 4, paragraph: 2, list: 3},
            hasPrefix: false, isAutoCopy: false, textTransform: 'capitalizeFirstWordInSentence'
        });
        const {document} = window;
        expect(output(window).split('. ')).toHaveLength(4);
        document.querySelector('[data-type="character"]').click();
        expect(output(window)).toHaveLength(100);
        document.querySelector('[data-type="word"]').click();
        expect(output(window).split(' ')).toHaveLength(7);
    });

    it('remembers the character quantity per type', async() => {
        const window = await loadPopup();
        const {document} = window;
        document.querySelector('[data-type="character"]').click();
        const number = document.querySelector('[data-quantity-number]');
        number.value = '42';
        number.dispatchEvent(new window.Event('change'));
        const saved = JSON.parse(window.localStorage.getItem('lipsum-generator'));
        expect(saved.type).toBe('character');
        expect(saved.rangeQuantity.character).toBe(42);
    });
});
