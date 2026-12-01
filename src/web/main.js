import '../../assets/js/lipsum.js'; // shared generator, sets window.Lipsum
import './web.css';
import {CASES, DEFAULT_STATE, FORMATS, PRESETS, RANGES} from './config.js';
import {countWords, format, toText} from './formats.js';
import {parseState, serializeState} from './url-state.js';
import {initAnalytics, track} from './analytics.js';
import {initPwa} from './pwa.js';

const STORAGE_KEY = 'lipsum-web';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

function loadSaved(){
    try{
        return {...DEFAULT_STATE, ...JSON.parse(localStorage.getItem(STORAGE_KEY))};
    }catch{
        return DEFAULT_STATE;
    }
}

let state = parseState(location.search, loadSaved());
let raw = '';
let output = '';
let text = '';

const el = {
    types: $$('[data-type]'),
    range: $('[data-range]'),
    number: $('[data-number]'),
    min: $('[data-range-min]'),
    max: $('[data-range-max]'),
    unit: $('[data-unit]'),
    presets: $('[data-presets]'),
    prefix: $('[data-prefix]'),
    textCase: $('[data-case]'),
    formats: $$('[data-format]'),
    output: $('[data-output]'),
    chars: $('[data-count-chars]'),
    words: $('[data-count-words]'),
    copy: $('[data-copy]'),
    slug: $('[data-copy-slug]'),
    regenerate: $('[data-regenerate]'),
    link: $('[data-copy-link]'),
    toast: $('[data-toast]'),
};

// presets
el.presets.innerHTML = PRESETS.map(p =>
    `<button type="button" class="chip" data-preset="${p.length}" data-label="${p.label}">${p.label} <span>${p.length}</span></button>`
).join('');

function generate(){
    raw = window.Lipsum.get({
        type: state.type,
        quantity: state.n,
        hasPrefix: state.prefix,
        textTransform: CASES[state.case],
    });
    render();
}

function render(){
    output = format(state.type, raw, state.format);
    text = toText(state.type, raw);
    el.output.textContent = output;
    el.output.classList.toggle('is-code', state.format !== 'text');
    el.chars.textContent = text.length.toLocaleString('en');
    el.words.textContent = countWords(text).toLocaleString('en');
}

function syncControls(){
    const range = RANGES[state.type];
    for(const button of el.types) button.setAttribute('aria-checked', String(button.dataset.type === state.type));
    for(const input of [el.range, el.number]){
        input.min = range.min;
        input.max = range.max;
        input.value = state.n;
    }
    el.min.textContent = range.min;
    el.max.textContent = range.max;
    el.unit.textContent = state.type === 'list' ? 'items' : `${state.type}s`;
    el.prefix.checked = state.prefix;
    el.textCase.value = state.case;
    for(const button of el.formats) button.setAttribute('aria-checked', String(button.dataset.format === state.format));
    for(const chip of el.presets.children){
        chip.classList.toggle('is-active', state.type === 'character' && Number(chip.dataset.preset) === state.n);
    }
    el.slug.disabled = state.type !== 'word';
    el.range.style.setProperty('--fill', `${((state.n - range.min) / (range.max - range.min)) * 100}%`);
}

function persist(){
    history.replaceState(null, '', location.pathname + serializeState(state) + location.hash);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function update(changes, {regenerate = true} = {}){
    state = {...state, ...changes};
    syncControls();
    if(regenerate) generate();
    else render(); // format changes keep the same text
    persist();
}

let toastTimer;
function toast(message){
    el.toast.textContent = message;
    el.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-visible'), 1400);
}

async function copy(value){
    try{
        await navigator.clipboard.writeText(value);
    }catch{
        const area = document.createElement('textarea');
        area.value = value;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.append(area);
        area.select();
        document.execCommand('copy');
        area.remove();
    }
}

const clampN = value => {
    const range = RANGES[state.type];
    return Math.min(range.max, Math.max(range.min, value));
};

// events
for(const button of el.types){
    button.addEventListener('click', () => {
        const type = button.dataset.type;
        if(type === state.type) return;
        const saved = loadSaved();
        update({type, n: saved.type === type ? saved.n : RANGES[type].default});
    });
}
el.range.addEventListener('input', () => update({n: Number(el.range.value)}));
el.number.addEventListener('input', () => {
    const value = parseInt(el.number.value, 10);
    const range = RANGES[state.type];
    if(!isNaN(value) && value >= range.min && value <= range.max && value !== state.n) update({n: value});
});
el.number.addEventListener('change', () => {
    const value = parseInt(el.number.value, 10);
    update({n: isNaN(value) ? state.n : clampN(value)});
});
el.prefix.addEventListener('change', () => update({prefix: el.prefix.checked}));
el.textCase.addEventListener('change', () => update({case: el.textCase.value}));
for(const button of el.formats){
    button.addEventListener('click', () => update({format: button.dataset.format}, {regenerate: false}));
}
el.presets.addEventListener('click', event => {
    const chip = event.target.closest('[data-preset]');
    if(!chip) return;
    update({type: 'character', n: Number(chip.dataset.preset)});
    track('preset_click', {preset: chip.dataset.label, quantity: state.n});
});
el.regenerate.addEventListener('click', () => {
    generate();
});
el.copy.addEventListener('click', async() => {
    await copy(output);
    toast(state.format === 'text' ? 'Copied to clipboard' : `Copied ${FORMATS[state.format]} to clipboard`);
    track('copy_text', {type: state.type, quantity: state.n, format: state.format});
});
el.output.addEventListener('click', () => el.copy.click());
el.output.addEventListener('keydown', event => {
    if(event.key === 'Enter' || event.key === ' '){
        event.preventDefault();
        el.copy.click();
    }
});
el.slug.addEventListener('click', async() => {
    const slug = text.toLowerCase().replace(/[^\w ]+/g, '').trim().replace(/ +/g, '-');
    await copy(slug);
    toast('Slug copied');
    track('copy_slug', {quantity: state.n});
});
el.link.addEventListener('click', async() => {
    await copy(location.origin + location.pathname + serializeState(state));
    toast('Link copied');
    track('copy_link', {type: state.type});
});
for(const link of $$('[data-extension-link]')){
    link.addEventListener('click', () => track('extension_click', {location: link.dataset.extensionLink}));
}

syncControls();
generate();
persist();
initAnalytics();
initPwa();
document.documentElement.classList.add('is-ready');
