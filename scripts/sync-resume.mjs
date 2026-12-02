#!/usr/bin/env node
/**
 * Reads public/resume.pdf and writes content/resume.md, the source of the
 * /resume page. The PDF is the single source of truth: replace it, run
 *
 *   npm run resume:sync
 *
 * then review the diff and commit both files.
 *
 * The PDF is read as positioned text runs. Layout is recovered from font
 * weight, indentation and alignment:
 *   - the largest text on page one is the name; centred lines under it are the
 *     tagline and contact details
 *   - bold ALL-CAPS lines at the left margin are section headings
 *   - bold lines at the left margin are entries; a right-aligned run on the
 *     same line is the date or place, and an italic line under it the company
 *   - "Name (meta): text" lines are compact project entries
 *   - indented lines are bullets; bold key + value lines under a skills
 *     heading become "key: value" rows
 *   - links are taken from the PDF's link annotations
 *
 * Phone numbers are dropped: they stay in the PDF for anyone who downloads it.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { getDocumentProxy } from 'unpdf';

const HERE = dirname(fileURLToPath(import.meta.url));
const PDF = resolve(HERE, process.argv[2] ?? '../public/resume.pdf');
const OUT = resolve(HERE, process.argv[3] ?? '../content/resume.md');

const BULLET_GLYPH = /^\s*([•●▪◦‣∙]\s*|[*-]\s+)/;
const GLYPH_ONLY = BULLET_GLYPH;

/* ------------------------------------------------------------- read pdf */

const fontStyle = name => ({
    bold: /bold|black|heavy|semibold|demi/i.test(name),
    italic: /italic|oblique/i.test(name),
    mono: /mono|courier|code|consol/i.test(name),
});

const readLines = async path => {
    const pdf = await getDocumentProxy(new Uint8Array(await readFile(path)), {
        fontExtraProperties: true, // keeps real font names, e.g. Carlito-Bold
    });
    const lines = [];

    for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        await page.getOperatorList(); // loads fonts so their names resolve
        const [content, annotations] = await Promise.all([
            page.getTextContent(),
            page.getAnnotations(),
        ]);
        const links = annotations.filter(a => a.url && a.rect);

        const fonts = {};
        const styleOf = id => {
            if (!(id in fonts)) {
                let name = '';
                try {
                    name = page.commonObjs.get(id)?.name ?? '';
                } catch {
                    /* font not loaded: treat as regular */
                }
                fonts[id] = fontStyle(name);
            }
            return fonts[id];
        };

        const linkAt = (x, y) =>
            links.find(
                ({ rect: [x1, y1, x2, y2] }) =>
                    x >= x1 - 1 && x <= x2 + 1 && y >= y1 - 1 && y <= y2 + 1,
            )?.url;

        let pendingBreak = false;
        const pageLines = [];

        for (const item of content.items) {
            if (!('str' in item)) continue;
            const [size, , , , x, y] = item.transform;

            if (item.str === '') {
                if (item.hasEOL) pendingBreak = true;
                continue;
            }

            const seg = {
                text: item.str,
                x,
                right: x + item.width,
                size: Math.abs(size),
                ...styleOf(item.fontName),
                url: linkAt(x + item.width / 2, y + Math.abs(size) / 3),
            };

            let line = pageLines.find(l => Math.abs(l.y - y) < 2);
            if (!line) {
                line = { page: p, y, segs: [], marker: false };
                pageLines.push(line);
            }
            if (pendingBreak && !line.segs.length) line.marker = true;
            pendingBreak = false;
            line.segs.push(seg);
        }

        pageLines.sort((a, b) => b.y - a.y);
        for (const line of pageLines) {
            line.segs.sort((a, b) => a.x - b.x);
            line.segs = line.segs.filter(s => s.text.trim() || s.text === ' ');
            if (!line.segs.some(s => s.text.trim())) continue;
            line.x = line.segs.find(s => s.text.trim()).x;
            line.right = Math.max(...line.segs.map(s => s.right));
            line.size = Math.max(...line.segs.map(s => s.size));
            line.text = line.segs.map(s => s.text).join('').trim();
            lines.push(line);
        }
    }

    return lines;
};

/* ------------------------------------------------------------- markdown */

const escapeMd = text => text.replace(/([*_`[\]])/g, '\\$1');

/** Segments to inline markdown: links and monospace survive, the rest is plain. */
const toInline = segs => {
    let out = '';
    for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        if (seg.url) {
            let label = seg.text;
            while (segs[i + 1]?.url === seg.url) label += segs[++i].text;
            const lead = label.match(/^\s*/)[0];
            const trail = label.match(/\s*$/)[0];
            out += `${lead}[${label.trim()}](${seg.url})${trail}`;
            continue;
        }
        if (seg.mono && seg.text.trim()) {
            let code = seg.text;
            while (segs[i + 1]?.mono && !segs[i + 1].url) code += segs[++i].text;
            const lead = code.match(/^\s*/)[0];
            const trail = code.match(/\s*$/)[0];
            out += `${lead}\`${code.trim()}\`${trail}`;
            continue;
        }
        out += escapeMd(seg.text);
    }
    return out;
};

/** Join wrapped lines; a line ending in a hyphen continues the same word. */
const joinWrapped = (a, b) => (/-$/.test(a) ? a + b : `${a} ${b}`);

const splitAtGap = (segs, gap = 30) => {
    for (let i = 1; i < segs.length; i++) {
        const prev = segs.slice(0, i).filter(s => s.text.trim()).at(-1);
        const next = segs[i];
        if (prev && next.text.trim() && next.x - prev.right > gap)
            return [segs.slice(0, i), segs.slice(i)];
    }
    return [segs, []];
};

const isAllCaps = text => {
    const letters = text.replace(/[^A-Za-z]/g, '');
    return letters.length >= 3 && letters === letters.toUpperCase();
};

const leadingBold = segs => {
    const first = segs.find(s => s.text.trim());
    return Boolean(first?.bold);
};

const toMarkdown = lines => {
    if (!lines.length) throw new Error('No text found in the PDF.');

    const left = Math.min(...lines.map(l => l.x));
    const right = Math.max(...lines.map(l => l.right));
    const width = right - left;
    const centre = left + width / 2;

    const isCentred = l =>
        l.x > left + 8 && Math.abs((l.x + l.right) / 2 - centre) < width * 0.08;

    /* Chrome-style PDFs mark each new block with an empty run; trust that
     * signal only when it separates blocks rather than every line. */
    const markerRatio = lines.filter(l => l.marker).length / lines.length;
    const useMarkers = markerRatio > 0.15 && markerRatio < 0.9;

    const out = [];
    const nameLine = lines.reduce((a, b) => (b.size > a.size ? b : a));
    out.push(`# ${nameLine.text}`, '');

    let i = lines.indexOf(nameLine) + 1;

    /* header: tagline and contact lines, centred under the name */
    const contact = [];
    const tagline = [];
    const looksLikeContact = line =>
        line.segs.some(s => s.url) || /@|\|/.test(line.text);
    while (
        i < lines.length &&
        !isAllCaps(lines[i].text) &&
        (isCentred(lines[i]) || looksLikeContact(lines[i]))
    ) {
        const line = lines[i++];
        if (!looksLikeContact(line)) {
            tagline.push(line.text);
            continue;
        }
        contact.push(...line.segs);
    }

    if (tagline.length) out.push(tagline.join(' '), '');

    if (contact.length) {
        const rows = [];
        const parts = [];
        let current = [];
        for (const seg of contact) {
            const pieces = seg.text.split('|');
            pieces.forEach((piece, k) => {
                if (k > 0) {
                    parts.push(current);
                    current = [];
                }
                if (piece) current.push({ ...seg, text: piece });
            });
        }
        parts.push(current);

        for (const part of parts) {
            const text = part
                .map(s => s.text)
                .join('')
                .trim()
                .replace(/^(phone|tel|mobile|email|e-mail|location)\s*:\s*/i, '');
            if (!text) continue;
            const url = part.find(s => s.url)?.url;
            if (/^\+?[\d\s()-]{7,}$/.test(text)) continue; // phone stays in the PDF
            if (url?.startsWith('mailto:') || /^\S+@\S+$/.test(text)) {
                rows.push(`- email: ${text}`);
            } else if (url) {
                const key = /linkedin/i.test(url)
                    ? 'linkedin'
                    : /github/i.test(url)
                      ? 'github'
                      : /twitter|x\.com/i.test(url)
                        ? 'x'
                        : 'site';
                rows.push(`- ${key}: [${text}](${url})`);
            } else {
                rows.push(`- location: ${text}`);
            }
        }
        const order = ['linkedin', 'github', 'x', 'site', 'email', 'location'];
        const rank = row => order.indexOf(row.match(/^- (\w+):/)[1]);
        rows.sort((a, b) => rank(a) - rank(b));
        if (rows.length) out.push('## CONTACT', '', ...rows, '');
    }

    /* body */
    let section = '';
    let block = null; // { kind: 'para' | 'bullet' | 'row', text, line }
    let lastEntry = false;

    const flush = () => {
        if (!block) return;
        if (block.kind === 'para') out.push(block.text, '');
        if (block.kind === 'bullet') out.push(`- ${block.text}`);
        if (block.kind === 'row') out.push(`- ${block.key}: ${block.text}`);
        block = null;
    };

    const endList = () => {
        flush();
        if (out.at(-1) !== '') out.push('');
    };

    const continues = (prev, line) => {
        if (!prev) return false;
        if (BULLET_GLYPH.test(line.text)) return false;
        if (useMarkers) return !line.marker;
        const prevFull = prev.right > right - 45;
        return prevFull && Math.abs(line.x - prev.x) < 4;
    };

    for (; i < lines.length; i++) {
        const line = lines[i];
        const text = line.text;
        const atLeft = line.x < left + 4;
        const bold = leadingBold(line.segs);

        /* section heading */
        if (atLeft && bold && isAllCaps(text) && line.segs.every(s => s.bold || !s.text.trim())) {
            endList();
            section = text.toUpperCase();
            out.push(`## ${section}`, '');
            lastEntry = false;
            continue;
        }

        /* summary before any section */
        if (!section) {
            if (block?.kind === 'para' && continues(block.line, line)) {
                block.text = joinWrapped(block.text, toInline(line.segs).trim());
                block.line = line;
                continue;
            }
            flush();
            out.push('## SUMMARY', '');
            section = 'SUMMARY';
            block = { kind: 'para', text: toInline(line.segs).trim(), line };
            continue;
        }

        /* skills table: bold key, value in a second column */
        if (/SKILL/.test(section) && atLeft && bold) {
            flush();
            const [keySegs, valueSegs] = splitAtGap(line.segs, 6);
            const key = keySegs.map(s => s.text).join('').trim().replace(/:$/, '');
            block = { kind: 'row', key, text: toInline(valueSegs).trim(), line };
            continue;
        }
        if (block?.kind === 'row' && !atLeft) {
            block.text = joinWrapped(block.text, toInline(line.segs).trim());
            block.line = line;
            continue;
        }

        /* entries: bold at the left margin */
        if (atLeft && bold) {
            endList();
            const [head, tail] = splitAtGap(line.segs);
            const boldPart = [];
            let k = 0;
            while (k < head.length && (head[k].bold || !head[k].text.trim())) boldPart.push(head[k++]);
            const rest = head.slice(k);

            const title = boldPart.map(s => s.text).join('').trim();
            const restText = rest.map(s => s.text).join('');
            const meta = tail.map(s => s.text).join('').trim();

            /* "Name (meta): description" compact project line */
            const compact = restText.match(/^\s*(\([^)]*\))?\s*:\s*/);
            if (compact && !meta) {
                const label = compact[1] ? ` _${compact[1]}_` : '';
                out.push(`### ${title}${label}`, '');
                let skip = compact[0].length;
                const body = [];
                for (const seg of rest) {
                    if (skip >= seg.text.length) {
                        skip -= seg.text.length;
                        continue;
                    }
                    body.push({ ...seg, text: seg.text.slice(skip) });
                    skip = 0;
                }
                block = { kind: 'bullet', text: toInline(body).trim(), line };
                lastEntry = false;
                continue;
            }

            const italic = restText.trim();
            const label = italic ? ` _${italic}_` : '';
            out.push(`### ${title}${label}${meta ? ` | ${meta}` : ''}`, '');
            lastEntry = true;
            continue;
        }

        /* continuation of the open paragraph or bullet */
        if (block && block.kind !== 'row' && continues(block.line, line)) {
            block.text = joinWrapped(block.text, toInline(line.segs).trim());
            block.line = line;
            continue;
        }

        /* italic line under an entry: company and place */
        if (atLeft && lastEntry && line.segs.every(s => s.italic || !s.text.trim())) {
            out.push(`_${text}_`, '');
            lastEntry = false;
            continue;
        }
        lastEntry = false;

        /* bullets: indented, or led by a bullet glyph */
        if (!atLeft || BULLET_GLYPH.test(text)) {
            flush();
            const first = line.segs.findIndex(s => s.text.trim());
            const segs = line.segs.map((s, k) =>
                k === first ? { ...s, text: s.text.replace(GLYPH_ONLY, '') } : s,
            );
            block = { kind: 'bullet', text: toInline(segs).trim(), line };
            continue;
        }

        /* anything else is a paragraph */
        endList();
        block = { kind: 'para', text: toInline(line.segs).trim(), line };
    }
    flush();

    return out
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
};

/* ------------------------------------------------------------------ main */

try {
    const lines = await readLines(PDF);
    const markdown = toMarkdown(lines);

    await mkdir(dirname(OUT), { recursive: true });
    await writeFile(
        OUT,
        `${markdown}\n\n<!-- synced from resume.pdf on ${new Date().toISOString().slice(0, 10)} -->\n`,
        'utf8',
    );

    const sections = (markdown.match(/^##\s+/gm) ?? []).length;
    const entries = (markdown.match(/^###\s+/gm) ?? []).length;
    console.log(
        `Wrote content/resume.md from resume.pdf: ${sections} sections, ${entries} entries.`,
    );
    console.log('Review the diff, then commit it.');
} catch (error) {
    console.error(`Resume sync failed: ${error.message}`);
    process.exit(1);
}
