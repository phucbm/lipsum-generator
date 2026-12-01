import {beforeAll, describe, expect, it} from 'vitest';
import {loadLipsum, SOURCE_WORDS} from './load-lipsum.js';

let Lipsum;
beforeAll(() => {
    Lipsum = loadLipsum();
});

const SOURCE = new Set([...SOURCE_WORDS, 'lorem', 'ipsum', 'dolor', 'sit', 'amet']);
const TRANSFORMS = ['capitalizeFirstWordInSentence', 'capitalize', 'uppercase', 'lowercase'];

describe('character', () => {
    it('is exactly N characters, whole words, ending with a period (N = 1..1000, all options)', () => {
        for(let n = 1; n <= 1000; n++){
            for(const textTransform of TRANSFORMS){
                for(const hasPrefix of [false, true]){
                    const result = Lipsum.get({type: 'character', quantity: n, textTransform, hasPrefix});
                    expect(result.length, `n=${n} ${textTransform} prefix=${hasPrefix}: "${result}"`).toBe(n);
                    if(n === 1) continue;
                    expect(result.endsWith('.')).toBe(true);
                    expect(result).not.toMatch(/ {2}|\.\.|^ | \./);
                    for(const token of result.slice(0, -1).split(/\.? /)){
                        expect(SOURCE.has(token.toLowerCase()), `"${token}" in "${result}"`).toBe(true);
                    }
                }
            }
        }
    });

    it('is random but always exact over many runs', () => {
        for(const n of [2, 3, 14, 15, 20, 50, 100, 150, 280]){
            const seen = new Set();
            for(let i = 0; i < 200; i++){
                const result = Lipsum.get({type: 'character', quantity: n});
                expect(result.length).toBe(n);
                seen.add(result);
            }
            if(n >= 14) expect(seen.size).toBeGreaterThan(10);
        }
    });

    it('starts with the prefix when it fits', () => {
        expect(Lipsum.get({type: 'character', quantity: 100, hasPrefix: true}).startsWith('Lorem ipsum dolor sit amet ')).toBe(true);
        expect(Lipsum.get({type: 'character', quantity: 6, hasPrefix: true})).toBe('Lorem.');
    });

    it('splits long text into capitalized sentences', () => {
        const result = Lipsum.get({type: 'character', quantity: 600});
        const sentences = result.slice(0, -1).split('. ');
        expect(sentences.length).toBeGreaterThan(3);
        for(const sentence of sentences) expect(sentence[0]).toBe(sentence[0].toUpperCase());
    });

    it('handles 0 and invalid input', () => {
        expect(Lipsum.get({type: 'character', quantity: 0})).toBe('');
        expect(Lipsum.get({type: 'character', quantity: 'abc'})).toBe('');
    });
});
