export interface SpreadsheetSheet {
  name: string;
  rows: string[][];
}

export interface LoadedSpreadsheet {
  fileName: string;
  sheets: SpreadsheetSheet[];
}

export interface LoadedWordDoc {
  fileName: string;
  originalBuffer: ArrayBuffer;
  /** Buffer with Wingdings/XML checkboxes normalized so preview & XML stay 100% in sync */
  workingBuffer: ArrayBuffer;
}

export function detectUploadedFormat(
  file: File
): "pdf-or-image" | "spreadsheet" | "word" | "unsupported" {
  const lower = file.name.toLowerCase();
  if (
    file.type === "application/pdf" ||
    lower.endsWith(".pdf") ||
    file.type.startsWith("image/") ||
    /\.(png|jpe?g|webp)$/.test(lower)
  ) {
    return "pdf-or-image";
  }
  if (/\.(xlsx|xls|csv)$/.test(lower)) {
    return "spreadsheet";
  }
  if (lower.endsWith(".docx")) {
    return "word";
  }
  return "unsupported";
}

export function colIndexToLetter(colIndex: number): string {
  let n = colIndex;
  let result = "";
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export async function loadSpreadsheetFile(file: File): Promise<LoadedSpreadsheet> {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  const sheets: SpreadsheetSheet[] = workbook.SheetNames.map((name) => {
    const ws = workbook.Sheets[name];
    const rawRows = ws
      ? (XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" }) as unknown[][])
      : [];

    const maxCols = Math.max(
      6,
      rawRows.reduce((max, row) => Math.max(max, Array.isArray(row) ? row.length : 0), 0)
    );
    const minRows = Math.max(12, rawRows.length + 2);

    const normalized: string[][] = [];
    for (let r = 0; r < minRows; r++) {
      const candidate = rawRows[r];
      const srcRow = Array.isArray(candidate) ? candidate : [];
      const row: string[] = [];
      for (let c = 0; c < maxCols; c++) {
        const val = srcRow[c];
        row.push(val === null || val === undefined ? "" : String(val));
      }
      normalized.push(row);
    }

    return { name, rows: normalized };
  });

  if (sheets.length === 0) {
    sheets.push({
      name: "Sheet1",
      rows: Array.from({ length: 12 }, () => Array.from({ length: 6 }, () => "")),
    });
  }

  return { fileName: file.name, sheets };
}

export async function exportSpreadsheetToXlsxBlob(
  workbookData: LoadedSpreadsheet
): Promise<Blob> {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  for (const sheet of workbookData.sheets) {
    let lastNonEmpty = sheet.rows.length - 1;
    while (
      lastNonEmpty > 0 &&
      sheet.rows[lastNonEmpty]?.every((cell) => cell.trim() === "")
    ) {
      lastNonEmpty -= 1;
    }
    const trimmedRows = sheet.rows.slice(0, lastNonEmpty + 1);
    const ws = XLSX.utils.aoa_to_sheet(trimmedRows);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31) || "Sheet");
  }

  const outBytes = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  return new Blob([outBytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export function exportSheetToCsvBlob(sheet: SpreadsheetSheet): Blob {
  const escapeCell = (val: string) => {
    if (/[",\r\n]/.test(val)) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  const csvBody = sheet.rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
  return new Blob(["\uFEFF" + csvBody], { type: "text/csv;charset=utf-8" });
}

// ============================================================================
// TRUE NATIVE .DOCX -> .DOCX XML-PRESERVING ENGINE
// ============================================================================

const W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const XML_NS = "http://www.w3.org/XML/1998/namespace";

// Common Wingdings / Wingdings 2 / Webdings checkbox symbol hex codes in OOXML <w:sym>
const WINGDING_UNCHECKED_CODES = new Set(["F0A8", "00A8", "F06F", "006F", "F070", "0070", "F071", "0071", "F0A3", "00A3"]);
const WINGDING_CHECKED_CODES = new Set(["F0FE", "00FE", "F0FD", "00FD", "F052", "0052", "F0FC", "00FC", "F050", "0050"]);

const CHECKBOX_CHAR_REGEX = /([\u2610\u2611\u2612\u25A1\u25A2\uF0A8\uF0FE\uF052])/g;
const CHECKED_CHARS = new Set(["\u2611", "\u2612", "\uF0FE", "\uF052"]);

/**
 * Loads a .docx file and normalizes Wingdings <w:sym> checkboxes into standard Unicode
 * ☐ / ☑ inside word/document.xml so every checkbox type works identically in browser & Word.
 */
export async function loadNativeWordFile(file: File): Promise<LoadedWordDoc> {
  const JSZip = (await import("jszip")).default;
  const originalBuffer = await file.arrayBuffer();

  try {
    const zip = await JSZip.loadAsync(originalBuffer);
    const docEntry = zip.file("word/document.xml");
    if (!docEntry) {
      return { fileName: file.name, originalBuffer, workingBuffer: originalBuffer };
    }

    const xmlStr = await docEntry.async("string");
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlStr, "application/xml");
    if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
      return { fileName: file.name, originalBuffer, workingBuffer: originalBuffer };
    }

    let modified = false;

    // 1. Convert Wingdings <w:sym> checkboxes into standard Unicode ☐ / ☑ <w:t> nodes
    const symNodes = Array.from(xmlDoc.getElementsByTagNameNS(W_NS, "sym"));
    for (const sym of symNodes) {
      const font = (sym.getAttribute("w:font") ?? sym.getAttribute("font") ?? "").toLowerCase();
      const charCode = (sym.getAttribute("w:char") ?? sym.getAttribute("char") ?? "").toUpperCase();
      if (!font.includes("wingding") && !font.includes("webding") && !font.includes("symbol")) {
        continue;
      }
      let replacement: string | null = null;
      if (WINGDING_UNCHECKED_CODES.has(charCode)) replacement = "\u2610";
      else if (WINGDING_CHECKED_CODES.has(charCode)) replacement = "\u2611";

      if (replacement && sym.parentNode) {
        const tNode = xmlDoc.createElementNS(W_NS, "w:t");
        tNode.textContent = replacement;
        sym.parentNode.replaceChild(tNode, sym);
        modified = true;
      }
    }

    // 2. Normalize private-use Wingdings chars embedded directly inside <w:t>
    const textNodes = Array.from(xmlDoc.getElementsByTagNameNS(W_NS, "t"));
    for (const tNode of textNodes) {
      const raw = tNode.textContent ?? "";
      if (/[\uF0A8\uF0FE\uF052]/.test(raw)) {
        tNode.textContent = raw
          .replace(/\uF0A8/g, "\u2610")
          .replace(/[\uF0FE\uF052]/g, "\u2611");
        modified = true;
      }
    }

    if (!modified) {
      return { fileName: file.name, originalBuffer, workingBuffer: originalBuffer };
    }

    const serializer = new XMLSerializer();
    zip.file("word/document.xml", serializer.serializeToString(xmlDoc));
    const workingBuffer = await zip.generateAsync({ type: "arraybuffer" });
    return { fileName: file.name, originalBuffer, workingBuffer };
  } catch {
    return { fileName: file.name, originalBuffer, workingBuffer: originalBuffer };
  }
}

export async function renderDocxIntoElement(
  buffer: ArrayBuffer,
  container: HTMLElement,
  onParagraphEdited?: (pIdx: number, newText: string) => void
): Promise<void> {
  const { renderAsync } = await import("docx-preview");
  container.innerHTML = "";
  await renderAsync(buffer, container, undefined, {
    className: "localdesk-docx",
    inWrapper: true,
    ignoreWidth: false,
    ignoreHeight: true,
    breakPages: true,
    renderHeaders: true,
    renderFooters: true,
  });

  // Index every body paragraph (<p>) in exact document order matching word/document.xml <w:body> <w:p>
  const bodyParagraphs = collectRenderedBodyParagraphs(container);
  bodyParagraphs.forEach((pEl, idx) => {
    pEl.setAttribute("data-docx-p-idx", String(idx));
  });

  enhanceDocxCheckboxes(container, onParagraphEdited);
}

/**
 * Collects rendered <p> elements inside the document body (excluding headers/footers)
 * so indices match <w:body> -> <w:p> in word/document.xml 1:1.
 */
export function collectRenderedBodyParagraphs(container: HTMLElement): HTMLElement[] {
  const sections = Array.from(container.querySelectorAll("section.localdesk-docx"));
  const targets: HTMLElement[] = [];

  if (sections.length === 0) {
    return Array.from(container.querySelectorAll("p"));
  }

  for (const section of sections) {
    const allP = Array.from(section.querySelectorAll("p"));
    for (const p of allP) {
      if (p.closest("header") || p.closest("footer")) continue;
      targets.push(p);
    }
  }
  return targets;
}

/**
 * Turns Unicode & normalized checkbox glyphs (☐, ☑, ☒, □) inside rendered Word (.docx)
 * forms into instant 1-click toggleable checkboxes that sync back to word/document.xml.
 */
function enhanceDocxCheckboxes(
  container: HTMLElement,
  onParagraphEdited?: (pIdx: number, newText: string) => void
): void {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let current = walker.nextNode();
  while (current) {
    if (
      current.nodeType === Node.TEXT_NODE &&
      current.nodeValue &&
      CHECKBOX_CHAR_REGEX.test(current.nodeValue)
    ) {
      textNodes.push(current as Text);
    }
    CHECKBOX_CHAR_REGEX.lastIndex = 0;
    current = walker.nextNode();
  }

  for (const node of textNodes) {
    const raw = node.nodeValue ?? "";
    const parts = raw.split(CHECKBOX_CHAR_REGEX);
    if (parts.length <= 1) continue;

    const fragment = document.createDocumentFragment();
    for (const part of parts) {
      if (!part) continue;
      if (part.length === 1 && CHECKBOX_CHAR_REGEX.test(part)) {
        CHECKBOX_CHAR_REGEX.lastIndex = 0;
        const span = document.createElement("span");
        const isChecked = CHECKED_CHARS.has(part);
        span.textContent = isChecked ? "\u2611" : "\u2610";
        span.setAttribute("data-docx-checkbox", "true");
        span.setAttribute("role", "checkbox");
        span.setAttribute("aria-checked", String(isChecked));
        span.setAttribute("contenteditable", "false");
        span.setAttribute("title", "Click to toggle checkmark");
        span.style.cursor = "pointer";
        span.style.userSelect = "none";
        span.style.display = "inline-block";
        span.style.padding = "0 2px";
        span.style.borderRadius = "3px";
        span.style.transition = "background-color 120ms ease";

        span.addEventListener("mouseenter", () => {
          span.style.backgroundColor = "rgba(37, 99, 235, 0.16)";
        });
        span.addEventListener("mouseleave", () => {
          span.style.backgroundColor = "transparent";
        });
        span.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const nowChecked = span.getAttribute("aria-checked") !== "true";
          span.textContent = nowChecked ? "\u2611" : "\u2610";
          span.setAttribute("aria-checked", String(nowChecked));

          const parentP = span.closest("p[data-docx-p-idx]");
          if (parentP) {
            const pIdx = Number(parentP.getAttribute("data-docx-p-idx"));
            if (!Number.isNaN(pIdx)) {
              onParagraphEdited?.(pIdx, parentP.textContent ?? "");
            }
          }
        });

        fragment.appendChild(span);
      } else {
        fragment.appendChild(document.createTextNode(part));
      }
      CHECKBOX_CHAR_REGEX.lastIndex = 0;
    }

    node.parentNode?.replaceChild(fragment, node);
  }
}

/**
 * Exports a 100% genuine native .docx archive by patching ONLY the edited <w:p> nodes
 * directly inside word/document.xml while keeping all original Word styles, tables,
 * borders, fonts, margins, headers, footers, and images completely untouched.
 */
export async function exportNativeDocxBlob(
  workingBuffer: ArrayBuffer,
  container: HTMLElement
): Promise<Blob> {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(workingBuffer);
  const docEntry = zip.file("word/document.xml");
  if (!docEntry) {
    throw new Error("Invalid .docx archive: missing word/document.xml.");
  }

  const xmlStr = await docEntry.async("string");
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlStr, "application/xml");
  const bodyEl = xmlDoc.getElementsByTagNameNS(W_NS, "body")[0];
  if (!bodyEl) {
    throw new Error("Invalid .docx structure: missing <w:body>.");
  }

  const xmlParagraphs = Array.from(bodyEl.getElementsByTagNameNS(W_NS, "p"));
  const renderedParagraphs = collectRenderedBodyParagraphs(container);

  const count = Math.min(xmlParagraphs.length, renderedParagraphs.length);
  for (let i = 0; i < count; i++) {
    const xmlP = xmlParagraphs[i];
    const domP = renderedParagraphs[i];
    if (!xmlP || !domP) continue;

    // Extract original plain text from XML paragraph
    const origXmlText = extractXmlParagraphText(xmlP);
    const currentDomText = (domP.innerText ?? domP.textContent ?? "").replace(/\r\n/g, "\n");

    // Only touch paragraphs the user actually modified (keeps untouched complex runs 100% verbatim!)
    if (normalizeComparable(origXmlText) === normalizeComparable(currentDomText)) {
      continue;
    }

    // Preserve paragraph properties (<w:pPr>) and the first run's formatting (<w:rPr>)
    const firstRun = xmlP.getElementsByTagNameNS(W_NS, "r")[0];
    const origRPrTemplate =
      (firstRun?.getElementsByTagNameNS(W_NS, "rPr")[0]?.cloneNode(true) as Element | null) ??
      null;

    // Collect ordered DOM segments distinguishing original runs vs LocalDesk Unicode inserts
    const segments = extractStyledDomSegments(domP);
    if (segments.length === 0) {
      segments.push({ text: currentDomText, isLocalDeskInsert: true });
    }

    // Remove existing runs / hyperlinks / sdt wrappers while keeping <w:pPr> and bookmarks
    const toRemove: ChildNode[] = [];
    for (const child of Array.from(xmlP.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const local = (child as Element).localName;
        if (local === "pPr" || local === "bookmarkStart" || local === "bookmarkEnd") {
          continue;
        }
      }
      toRemove.push(child);
    }
    for (const node of toRemove) {
      xmlP.removeChild(node);
    }

    // Rebuild runs: original text keeps original SutonnyMJ/font; newly inserted voice/Unicode text uses Unicode-safe font
    for (const seg of segments) {
      if (!seg.text) continue;
      const newRun = xmlDoc.createElementNS(W_NS, "w:r");

      const containsUnicodeBangla = /[\u0980-\u09FF]/.test(seg.text);
      const shouldOverrideLegacyAnsi = seg.isLocalDeskInsert || containsUnicodeBangla;

      if (origRPrTemplate) {
        const rPr = origRPrTemplate.cloneNode(true) as Element;
        if (shouldOverrideLegacyAnsi) {
          sanitizeLegacyAnsiFonts(rPr);
        }
        newRun.appendChild(rPr);
      } else if (shouldOverrideLegacyAnsi) {
        const rPr = xmlDoc.createElementNS(W_NS, "w:rPr");
        const rf = xmlDoc.createElementNS(W_NS, "w:rFonts");
        rf.setAttribute("w:ascii", "Calibri");
        rf.setAttribute("w:hAnsi", "Calibri");
        rf.setAttribute("w:cs", "Nikosh");
        rPr.appendChild(rf);
        newRun.appendChild(rPr);
      }

      const lines = seg.text.split("\n");
      lines.forEach((line, lineIdx) => {
        if (lineIdx > 0) {
          newRun.appendChild(xmlDoc.createElementNS(W_NS, "w:br"));
        }
        const tEl = xmlDoc.createElementNS(W_NS, "w:t");
        tEl.setAttributeNS(XML_NS, "xml:space", "preserve");
        tEl.textContent = line;
        newRun.appendChild(tEl);
      });

      xmlP.appendChild(newRun);
    }
  }

  const serializer = new XMLSerializer();
  zip.file("word/document.xml", serializer.serializeToString(xmlDoc));

  const outBytes = await zip.generateAsync({
    type: "arraybuffer",
    compression: "DEFLATE",
  });

  return new Blob([outBytes], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

function extractXmlParagraphText(xmlP: Element): string {
  const parts: string[] = [];
  const children = Array.from(xmlP.getElementsByTagNameNS(W_NS, "*"));
  for (const el of children) {
    if (el.localName === "t") {
      parts.push(el.textContent ?? "");
    } else if (el.localName === "tab") {
      parts.push("\t");
    } else if (el.localName === "br") {
      parts.push("\n");
    }
  }
  return parts.join("");
}

function normalizeComparable(s: string): string {
  return s.replace(/\u00A0/g, " ").replace(/\r\n/g, "\n").trim();
}

interface StyledSegment {
  text: string;
  isLocalDeskInsert: boolean;
}

function extractStyledDomSegments(root: HTMLElement): StyledSegment[] {
  const segments: StyledSegment[] = [];

  const pushText = (text: string, isInsert: boolean) => {
    if (!text) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.isLocalDeskInsert === isInsert) {
      prev.text += text;
    } else {
      segments.push({ text, isLocalDeskInsert: isInsert });
    }
  };

  const walk = (node: Node, insideInsert: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) {
      pushText((node.nodeValue ?? "").replace(/\r\n/g, "\n"), insideInsert);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    if (el.tagName === "BR") {
      pushText("\n", insideInsert);
      return;
    }
    const nextInsert =
      insideInsert || el.getAttribute("data-localdesk-insert") === "true";
    for (const child of Array.from(el.childNodes)) {
      walk(child, nextInsert);
    }
  };

  walk(root, false);
  return segments;
}

function sanitizeLegacyAnsiFonts(rPr: Element): void {
  const rFontsList = Array.from(rPr.getElementsByTagNameNS(W_NS, "rFonts"));
  for (const rf of rFontsList) {
    const attrs = ["w:ascii", "w:hAnsi", "w:cs", "w:eastAsia", "ascii", "hAnsi", "cs"];
    const hasLegacyAnsi = attrs.some((a) =>
      (rf.getAttribute(a) ?? "").toLowerCase().includes("sutonny")
    );
    if (hasLegacyAnsi) {
      rf.setAttribute("w:ascii", "Calibri");
      rf.setAttribute("w:hAnsi", "Calibri");
      rf.setAttribute("w:cs", "Nikosh");
    }
  }
}
