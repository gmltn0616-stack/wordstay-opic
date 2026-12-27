const vendor = new URL('./pdfjs/', import.meta.url);
const hangul = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
const latin = /[A-Za-z]/;

function rowsFromPage(items) {
  const rows = [];
  const atoms = items.filter(item => item.str?.trim()).map(item => ({
    text: item.str.trim(), x: item.transform[4], y: item.transform[5],
    width: item.width, size: Math.max(8, Math.abs(item.transform[3]))
  })).sort((a, b) => b.y - a.y);
  for (const atom of atoms) {
    const line = rows.at(-1);
    if (line && Math.abs(line.y - atom.y) <= 2.6) line.atoms.push(atom);
    else rows.push({ y: atom.y, atoms: [atom] });
  }
  return rows.map(row => {
    let end = null;
    return row.atoms.sort((a, b) => a.x - b.x).map(atom => {
      const gap = end === null ? 0 : atom.x - end;
      end = atom.x + atom.width;
      const separator = gap > Math.max(9, atom.size * 0.85) ? '\t' : gap > 0.9 ? ' ' : '';
      return separator + atom.text;
    }).join('');
  });
}

function wordText(text) {
  return text.trim()
    .replace(/^(?:[•●▪]\s*|\d{1,4}[.):]\s*)/, '')
    .replace(/\s*\((?:n|v|adj|adv|prep|conj|pron)\.?\)\s*$/i, '')
    .trim();
}

function isWord(text) {
  return latin.test(text) && !hangul.test(text)
    && !/^(?:english|word|words|meaning|vocabulary|definition|unit\s+\d+|page\s+\d+)$/i.test(text);
}

export function parseVocabularyRows(lines) {
  const entries = [];
  let unmatched = null;
  const add = (word, meaning) => {
    const entry = { word: wordText(word), meaning: meaning.trim() };
    if (!isWord(entry.word) || /^(?:뜻|한글 뜻|한국어|한글|해석)$/.test(entry.meaning)) return;
    entries.push(entry);
    unmatched = entry.meaning ? null : entry;
  };
  for (const source of lines) {
    const text = source.trim();
    if (!text) continue;
    const cells = text.split(/\t+| {2,}|\s+[–—\-｜|=]\s+|:\s*/).map(cell => cell.trim()).filter(Boolean)
      .filter(cell => !/^\d+[.)]?$/.test(cell));
    if (cells.length > 1 && isWord(wordText(cells[0]))) {
      let added = false;
      for (let i = 0; i < cells.length - 1; i += 2) {
        if (!isWord(wordText(cells[i]))) break;
        if (isWord(wordText(cells[i + 1])) && cells.length > 2) break;
        add(cells[i], cells[i + 1]);
        added = true;
      }
      if (added) continue;
    }
    const split = text.search(hangul);
    if (split > 0 && isWord(wordText(text.slice(0, split)))) {
      const word = text.slice(0, split).replace(/[\s:|=–—-]+$/, '');
      add(word, text.slice(split));
    } else if (split === 0 && unmatched) {
      unmatched.meaning = text;
      unmatched = null;
    } else if (split < 0 && isWord(wordText(text))) {
      add(text, '');
    }
  }
  return entries;
}

export async function readVocabularyPdf(file, onProgress = () => {}) {
  const pdfjs = await import(new URL('pdf.min.mjs', vendor));
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', vendor).href;
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    cMapUrl: new URL('cmaps/', vendor).href,
    cMapPacked: true,
    standardFontDataUrl: new URL('standard_fonts/', vendor).href,
    wasmUrl: new URL('wasm/', vendor).href,
    isEvalSupported: false
  });
  const lines = [];
  try {
    const document = await task.promise;
    for (let index = 1; index <= document.numPages; index++) {
      onProgress(index, document.numPages);
      const page = await document.getPage(index);
      const content = await page.getTextContent();
      lines.push(...rowsFromPage(content.items));
      page.cleanup();
    }
  } finally {
    await task.destroy().catch(() => {});
  }
  return { entries: parseVocabularyRows(lines), text: lines.join('\n') };
}
