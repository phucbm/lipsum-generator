import {describe, expect, it} from 'vitest';
import {countWords, format, toBlocks, toText} from '../src/web/formats.js';
import {parseState, serializeState} from '../src/web/url-state.js';
import {DEFAULT_STATE, PRESETS, RANGES} from '../src/web/config.js';

describe('formats', () => {
    const list = '<ul><li>Lorem ipsum dolor.</li><li>Sit amet elit.</li></ul>';
    const paragraphs = 'First para one. Two.\n\nSecond para.';

    it('splits lipsum output into blocks', () => {
        expect(toBlocks('list', list)).toEqual(['Lorem ipsum dolor.', 'Sit amet elit.']);
        expect(toBlocks('paragraph', paragraphs)).toEqual(['First para one. Two.', 'Second para.']);
        expect(toBlocks('sentence', 'One two. Three four.')).toEqual(['One two.', 'Three four.']);
        expect(toBlocks('word', 'Lorem ipsum dolor')).toEqual(['Lorem', 'ipsum', 'dolor']);
        expect(toBlocks('character', 'Diam fames.')).toEqual(['Diam fames.']);
    });

    it('plain text', () => {
        expect(toText('list', list)).toBe('Lorem ipsum dolor.\nSit amet elit.');
        expect(format('paragraph', paragraphs, 'text')).toBe(paragraphs);
    });

    it('html', () => {
        expect(format('list', list, 'html')).toBe('<ul>\n  <li>Lorem ipsum dolor.</li>\n  <li>Sit amet elit.</li>\n</ul>');
        expect(format('paragraph', paragraphs, 'html')).toBe('<p>First para one. Two.</p>\n<p>Second para.</p>');
        expect(format('sentence', 'One two.', 'html')).toBe('<p>One two.</p>');
    });

    it('markdown', () => {
        expect(format('list', list, 'md')).toBe('- Lorem ipsum dolor.\n- Sit amet elit.');
        expect(format('paragraph', paragraphs, 'md')).toBe(paragraphs);
    });

    it('json', () => {
        expect(JSON.parse(format('list', list, 'json'))).toEqual(['Lorem ipsum dolor.', 'Sit amet elit.']);
        expect(JSON.parse(format('word', 'Lorem ipsum', 'json'))).toEqual(['Lorem', 'ipsum']);
        expect(JSON.parse(format('character', 'Diam fames nascetur.', 'json'))).toEqual(['Diam fames nascetur.']);
    });

    it('counts words', () => {
        expect(countWords('')).toBe(0);
        expect(countWords(' Lorem  ipsum\ndolor ')).toBe(3);
    });
});

describe('url state', () => {
    it('defaults to an empty query', () => {
        expect(serializeState(DEFAULT_STATE)).toBe('');
        expect(parseState('')).toEqual(DEFAULT_STATE);
    });

    it('round-trips every field', () => {
        const state = {type: 'character', n: 120, prefix: true, case: 'upper', format: 'html'};
        const query = serializeState(state);
        expect(query).toBe('?type=character&n=120&prefix=1&case=upper&format=html');
        expect(parseState(query)).toEqual(state);
    });

    it('uses the type default when n is missing', () => {
        expect(parseState('?type=character').n).toBe(RANGES.character.default);
    });

    it('clamps and ignores invalid values', () => {
        expect(parseState('?type=character&n=99999').n).toBe(1000);
        expect(parseState('?type=word&n=-4').n).toBe(1);
        expect(parseState('?type=nope&n=abc&case=weird&format=pdf')).toEqual(DEFAULT_STATE);
    });

    it('lets the URL override saved settings, key by key', () => {
        const saved = {type: 'sentence', n: 7, prefix: true, case: 'lower', format: 'md'};
        expect(parseState('?format=json', saved)).toEqual({...saved, format: 'json'});
        expect(parseState('', saved)).toEqual(saved);
    });
});

describe('presets', () => {
    it('are all valid character counts', () => {
        for(const preset of PRESETS){
            expect(preset.length).toBeGreaterThanOrEqual(RANGES.character.min);
            expect(preset.length).toBeLessThanOrEqual(RANGES.character.max);
        }
    });
});
