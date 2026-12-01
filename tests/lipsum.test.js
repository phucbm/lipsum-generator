import {beforeAll, describe, expect, it} from 'vitest';
import {loadLipsum} from './load-lipsum.js';

let Lipsum;
beforeAll(() => {
    Lipsum = loadLipsum();
});

const words = text => text.trim().split(/\s+/);

describe('word', () => {
    it('returns the requested number of unique words', () => {
        for(const quantity of [1, 5, 20, 99]){
            const result = Lipsum.get({type: 'word', quantity});
            expect(words(result)).toHaveLength(quantity);
            expect(new Set(words(result).map(w => w.toLowerCase())).size).toBe(quantity);
        }
    });

    it('capitalizes only the first word by default', () => {
        const result = Lipsum.get({type: 'word', quantity: 10});
        expect(result[0]).toBe(result[0].toUpperCase());
        expect(result.slice(1)).toBe(result.slice(1).toLowerCase());
    });
});

describe('sentence', () => {
    it('returns the requested number of sentences, each ending with a period', () => {
        for(const quantity of [1, 3, 15]){
            const result = Lipsum.get({type: 'sentence', quantity});
            expect(result.endsWith('.')).toBe(true);
            expect(result.split('. ')).toHaveLength(quantity);
        }
    });
});

describe('paragraph', () => {
    it('separates paragraphs with a blank line', () => {
        for(const quantity of [1, 2, 10]){
            const result = Lipsum.get({type: 'paragraph', quantity});
            expect(result.split('\n\n')).toHaveLength(quantity);
        }
    });
});

describe('list', () => {
    it('returns a <ul> with the requested number of <li>', () => {
        const result = Lipsum.get({type: 'list', quantity: 4});
        expect(result.startsWith('<ul><li>')).toBe(true);
        expect(result.endsWith('</li></ul>')).toBe(true);
        expect(result.match(/<li>/g)).toHaveLength(4);
    });

    it('puts the prefix inside the first item', () => {
        const result = Lipsum.get({type: 'list', quantity: 3, hasPrefix: true});
        expect(result.startsWith('<ul><li>Lorem ipsum dolor sit amet')).toBe(true);
    });
});

describe('prefix', () => {
    it('starts with "Lorem ipsum dolor sit amet" when there are enough words', () => {
        expect(Lipsum.get({type: 'word', quantity: 10, hasPrefix: true}).startsWith('Lorem ipsum dolor sit amet ')).toBe(true);
        expect(Lipsum.get({type: 'sentence', quantity: 2, hasPrefix: true}).startsWith('Lorem ipsum dolor sit amet')).toBe(true);
    });

    it('uses only as many prefix words as the output has', () => {
        expect(Lipsum.get({type: 'word', quantity: 2, hasPrefix: true})).toBe('Lorem ipsum');
    });
});

describe('text transform', () => {
    it('uppercase', () => {
        const result = Lipsum.get({type: 'sentence', quantity: 3, textTransform: 'uppercase'});
        expect(result).toBe(result.toUpperCase());
    });

    it('lowercase', () => {
        const result = Lipsum.get({type: 'sentence', quantity: 3, textTransform: 'lowercase'});
        expect(result).toBe(result.toLowerCase());
    });

    it('capitalize every word', () => {
        const result = Lipsum.get({type: 'word', quantity: 10, textTransform: 'capitalize'});
        for(const word of words(result)) expect(word[0]).toBe(word[0].toUpperCase());
    });

    it('capitalizes the first word of every sentence by default', () => {
        const result = Lipsum.get({type: 'sentence', quantity: 5});
        for(const sentence of result.split('. ')) expect(sentence[0]).toBe(sentence[0].toUpperCase());
    });
});
