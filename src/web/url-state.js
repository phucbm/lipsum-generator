import {CASES, DEFAULT_STATE, FORMATS, RANGES} from './config.js';

const clamp = (value, {min, max}) => Math.min(max, Math.max(min, value));

/**
 * Read state from a query string. Unknown or invalid values fall back to `base`.
 * Only keys present in the URL override `base` (saved settings or defaults).
 */
export function parseState(search, base = DEFAULT_STATE){
    const params = new URLSearchParams(search);
    const state = {...DEFAULT_STATE, ...base};

    const type = params.get('type');
    if(type && RANGES[type]){
        state.type = type;
        if(!params.has('n')) state.n = RANGES[type].default;
    }
    if(!RANGES[state.type]) state.type = DEFAULT_STATE.type;

    if(params.has('n')){
        const n = parseInt(params.get('n'), 10);
        if(!isNaN(n)) state.n = n;
    }
    state.n = clamp(Number.isFinite(state.n) ? state.n : RANGES[state.type].default, RANGES[state.type]);

    if(params.has('prefix')) state.prefix = params.get('prefix') === '1';
    const textCase = params.get('case');
    if(textCase && CASES[textCase]) state.case = textCase;
    const format = params.get('format');
    if(format && FORMATS[format]) state.format = format;
    return state;
}

/** Query string with only the values that differ from the defaults ('' when all default). */
export function serializeState(state){
    const params = new URLSearchParams();
    if(state.type !== DEFAULT_STATE.type) params.set('type', state.type);
    if(state.n !== RANGES[state.type].default) params.set('n', String(state.n));
    if(state.prefix) params.set('prefix', '1');
    if(state.case !== DEFAULT_STATE.case) params.set('case', state.case);
    if(state.format !== DEFAULT_STATE.format) params.set('format', state.format);
    const query = params.toString();
    return query ? `?${query}` : '';
}
