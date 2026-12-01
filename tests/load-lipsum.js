import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

/**
 * lipsum.js is a plain script (IIFE) that attaches to window.Lipsum,
 * because the popup loads it with <script> and the extension injects it
 * with chrome.scripting.executeScript. Evaluate it the same way here.
 */
export function loadLipsum(){
    const code = readFileSync(resolve(import.meta.dirname, '../assets/js/lipsum.js'), 'utf8');
    delete window.Lipsum;
    new Function(code).call(window);
    return window.Lipsum;
}

export const SOURCE_WORDS = readFileSync(resolve(import.meta.dirname, '../assets/js/lipsum.js'), 'utf8')
    .match(/sourceString: '([^']+)'/)[1].split(' ');
