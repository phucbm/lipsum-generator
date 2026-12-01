// Quantity ranges per type. Same as the extension popup (assets/js/main.js).
// Word stays at 99: the generator picks unique words from ~190 source words.
export const RANGES = {
    word: {min: 1, max: 99, default: 5},
    sentence: {min: 1, max: 15, default: 3},
    paragraph: {min: 1, max: 10, default: 2},
    list: {min: 1, max: 10, default: 3},
    character: {min: 1, max: 1000, default: 100},
};

export const TYPES = Object.keys(RANGES);

export const TYPE_LABELS = {
    word: 'Words', sentence: 'Sentences', paragraph: 'Paragraphs', list: 'List', character: 'Characters',
};

// Text case: URL value -> lipsum.js textTransform
export const CASES = {
    first: 'capitalizeFirstWordInSentence',
    capitalize: 'capitalize',
    upper: 'uppercase',
    lower: 'lowercase',
};

export const FORMATS = {text: 'Plain text', html: 'HTML', md: 'Markdown', json: 'JSON'};

// Common UI field lengths (characters). Edit freely: label + length.
export const PRESETS = [
    {label: 'Nav item', length: 15},
    {label: 'Button', length: 20},
    {label: 'Card title', length: 40},
    {label: 'Headline', length: 60},
    {label: 'Push notification', length: 110},
    {label: 'Card body', length: 150},
    {label: 'Meta description', length: 155},
    {label: 'Tweet / X post', length: 280},
    {label: 'Product description', length: 500},
];

export const DEFAULT_STATE = {type: 'word', n: RANGES.word.default, prefix: false, case: 'first', format: 'text'};
