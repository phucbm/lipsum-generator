/**
 * Turn lipsum.js output into structured blocks, then into each copy format.
 * lipsum.js returns: plain text (word, sentence, character), paragraphs joined by a
 * blank line (paragraph), or '<ul><li>…</li></ul>' (list).
 */

export function toBlocks(type, raw){
    if(!raw) return [];
    switch(type){
        case 'paragraph':
            return raw.split(/\n\n+/).map(p => p.trim()).filter(Boolean);
        case 'list':
            return [...raw.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => m[1].trim());
        case 'word':
            return raw.trim().split(/\s+/);
        case 'sentence':
            return raw.trim().split(/(?<=\.)\s+/);
        default:
            return [raw.trim()];
    }
}

const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Plain text: what the user sees and what character counts refer to. */
export function toText(type, raw){
    const blocks = toBlocks(type, raw);
    if(type === 'list') return blocks.join('\n');
    if(type === 'paragraph') return blocks.join('\n\n');
    return raw.trim();
}

export function format(type, raw, as = 'text'){
    const blocks = toBlocks(type, raw);
    switch(as){
        case 'html':
            if(type === 'list') return `<ul>\n${blocks.map(b => `  <li>${escapeHtml(b)}</li>`).join('\n')}\n</ul>`;
            if(type === 'paragraph') return blocks.map(b => `<p>${escapeHtml(b)}</p>`).join('\n');
            return `<p>${escapeHtml(toText(type, raw))}</p>`;
        case 'md':
            if(type === 'list') return blocks.map(b => `- ${b}`).join('\n');
            return toText(type, raw);
        case 'json':
            return JSON.stringify(type === 'character' ? [toText(type, raw)] : blocks, null, 2);
        default:
            return toText(type, raw);
    }
}

export function countWords(text){
    const t = text.trim();
    return t ? t.split(/\s+/).length : 0;
}
