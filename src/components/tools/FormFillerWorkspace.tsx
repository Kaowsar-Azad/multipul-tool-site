"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  FileImage,
  FileSpreadsheet,
  FileText,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Minus,
  Move,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  SUPPORTED_LANGUAGES,
  TARGET_TRANSLATION_LANGUAGES,
  getLanguageBySpeechCode,
} from "@/config/site";
import {
  SpeechController,
  isSpeechRecognitionSupported,
  type SpeechStatus,
} from "@/engines/speech";
import {
  detectTranslationCapability,
  preloadWasmTranslator,
  translateOnDevice,
  warmupChromeTranslator,
  type TranslationCapability,
  type TranslationProgress,
} from "@/engines/translator";
import {
  createSampleDemoForm,
  exportFilledPagePngBlob,
  exportFilledPdfBytes,
  loadFormDocument,
  triggerBlobDownload,
  type FormTextField,
  type LoadedFormDocument,
} from "@/engines/pdfFormEngine";
import {
  colIndexToLetter,
  detectUploadedFormat,
  exportNativeDocxBlob,
  exportSheetToCsvBlob,
  exportSpreadsheetToXlsxBlob,
  loadNativeWordFile,
  loadSpreadsheetFile,
  renderDocxIntoElement,
  type LoadedSpreadsheet,
  type LoadedWordDoc,
} from "@/engines/officeFormEngine";
import { BrowserSupportBanner } from "@/components/ui/BrowserSupportBanner";

const INK_COLORS = [
  { label: "Ink Black", value: "#0f172a" },
  { label: "Pen Blue", value: "#1d4ed8" },
  { label: "Slate Dark", value: "#334155" },
] as const;

type ActiveWorkspaceMode = "empty" | "pdf-image" | "spreadsheet" | "word";

export function FormFillerWorkspace() {
  const [mode, setMode] = useState<ActiveWorkspaceMode>("empty");

  // PDF / Image state
  const [doc, setDoc] = useState<LoadedFormDocument | null>(null);
  const [activePage, setActivePage] = useState(0);
  const [fields, setFields] = useState<FormTextField[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Excel / CSV state
  const [spreadsheet, setSpreadsheet] = useState<LoadedSpreadsheet | null>(null);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number }>({
    row: 0,
    col: 0,
  });

  // Word (.docx) state
  const [wordDoc, setWordDoc] = useState<LoadedWordDoc | null>(null);
  const docxContainerRef = useRef<HTMLDivElement | null>(null);
  const savedWordRangeRef = useRef<Range | null>(null);

  // Voice & translation settings
  const [speechLang, setSpeechLang] = useState("bn-BD");
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [targetIso, setTargetIso] = useState("en");

  // Default typography for PDF boxes
  const [defaultFontSize, setDefaultFontSize] = useState(13);
  const [defaultColor, setDefaultColor] = useState<string>(INK_COLORS[0].value);
  const [defaultWhiteout, setDefaultWhiteout] = useState(false);

  // Engine states
  const [speechSupported, setSpeechSupported] = useState(true);
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>("idle");
  const [interimText, setInterimText] = useState("");
  const [capability, setCapability] = useState<TranslationCapability | null>(null);
  const [translating, setTranslating] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<TranslationProgress | null>(null);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const dragDepthRef = useRef(0);
  const [exporting, setExporting] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const pageContainerRef = useRef<HTMLDivElement | null>(null);
  const [renderedWidth, setRenderedWidth] = useState(800);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const speechControllerRef = useRef<SpeechController | null>(null);
  const selectedIdRef = useRef<string | null>(selectedId);
  selectedIdRef.current = selectedId;
  const selectedCellRef = useRef(selectedCell);
  selectedCellRef.current = selectedCell;
  const activeSheetIdxRef = useRef(activeSheetIdx);
  activeSheetIdxRef.current = activeSheetIdx;
  const autoTranslateRef = useRef(autoTranslate);
  autoTranslateRef.current = autoTranslate;
  const targetIsoRef = useRef(targetIso);
  targetIsoRef.current = targetIso;

  const dragRef = useRef<{
    fieldId: string;
    startClientX: number;
    startClientY: number;
    originXPct: number;
    originYPct: number;
  } | null>(null);

  const sourceLang = useMemo(() => getLanguageBySpeechCode(speechLang), [speechLang]);

  const selectedField = useMemo(
    () => fields.find((f) => f.id === selectedId) ?? null,
    [fields, selectedId]
  );

  const currentPageObj = doc?.pages[activePage] ?? null;

  const pageFields = useMemo(
    () => fields.filter((f) => f.pageIndex === activePage),
    [fields, activePage]
  );

  const currentSheet = spreadsheet?.sheets[activeSheetIdx] ?? null;

  useEffect(() => {
    setSpeechSupported(isSpeechRecognitionSupported());
    speechControllerRef.current = new SpeechController();
    return () => {
      speechControllerRef.current?.destroy();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    detectTranslationCapability(sourceLang.isoCode, targetIso).then((cap) => {
      if (!cancelled) setCapability(cap);
    });
    return () => {
      cancelled = true;
    };
  }, [sourceLang.isoCode, targetIso]);

  useEffect(() => {
    const el = pageContainerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width && width > 0) setRenderedWidth(width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [doc, activePage, mode]);

  // Render Word (.docx) whenever wordDoc changes
  useEffect(() => {
    if (mode !== "word" || !wordDoc || !docxContainerRef.current) return;
    let cancelled = false;
    const targetEl = docxContainerRef.current;

    renderDocxIntoElement(wordDoc.workingBuffer, targetEl)
      .then(() => {
        if (!cancelled) {
          targetEl.setAttribute("contenteditable", "true");
          targetEl.setAttribute("spellcheck", "false");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error ? err.message : "Could not render Word (.docx) document."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [mode, wordDoc]);

  // Reliably track Word cursor selection on mouse clicks, mobile taps, and keyboard arrows
  useEffect(() => {
    if (mode !== "word") return;
    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      if (docxContainerRef.current?.contains(range.commonAncestorContainer)) {
        savedWordRangeRef.current = range.cloneRange();
      }
    };
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, [mode]);

  const handleFileLoad = async (file: File) => {
    speechControllerRef.current?.stop();
    setErrorMessage(null);
    setStatusMessage(null);
    setLoadingDoc(true);
    try {
      const kind = detectUploadedFormat(file);
      if (kind === "pdf-or-image") {
        const loaded = await loadFormDocument(file);
        setDoc(loaded);
        setSpreadsheet(null);
        setWordDoc(null);
        setActivePage(0);
        setFields([]);
        setSelectedId(null);
        setMode("pdf-image");
        setStatusMessage(
          `Loaded "${loaded.fileName}" (${loaded.pages.length} ${
            loaded.pages.length === 1 ? "page" : "pages"
          }) locally. Click any blank cell to type or speak.`
        );
      } else if (kind === "spreadsheet") {
        const loaded = await loadSpreadsheetFile(file);
        setSpreadsheet(loaded);
        setDoc(null);
        setWordDoc(null);
        setActiveSheetIdx(0);
        setSelectedCell({ row: 0, col: 0 });
        setMode("spreadsheet");
        setStatusMessage(
          `Opened "${loaded.fileName}" (${loaded.sheets.length} sheet${
            loaded.sheets.length === 1 ? "" : "s"
          }). Click any cell and tap Speak to fill.`
        );
      } else if (kind === "word") {
        const loadedWord = await loadNativeWordFile(file);
        setWordDoc(loadedWord);
        setDoc(null);
        setSpreadsheet(null);
        setMode("word");
        setStatusMessage(
          `Opened "${file.name}" natively. Click any cell to type/speak, click any ☐/☑ box to toggle, then Download .DOCX.`
        );
      } else {
        throw new Error(
          "Unsupported file format. Please upload PDF, Word (.docx), Excel (.xlsx / .csv), or an image (JPG, PNG, WebP)."
        );
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not load file.");
    } finally {
      setLoadingDoc(false);
    }
  };

  const handleLoadSample = async () => {
    speechControllerRef.current?.stop();
    setErrorMessage(null);
    setLoadingDoc(true);
    try {
      const sample = await createSampleDemoForm();
      setDoc(sample);
      setSpreadsheet(null);
      setWordDoc(null);
      setActivePage(0);
      setFields([
        {
          id: "sample-name",
          pageIndex: 0,
          xPct: 0.072,
          yPct: 0.158,
          widthPct: 0.84,
          text: "",
          fontSize: 15,
          color: defaultColor,
          whiteout: false,
        },
      ]);
      setSelectedId("sample-name");
      setMode("pdf-image");
      setStatusMessage(
        "Sample form ready! Click directly inside Field #1 to type or click Speak right above the box."
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not generate sample form.");
    } finally {
      setLoadingDoc(false);
    }
  };

  const updateField = useCallback((id: string, patch: Partial<FormTextField>) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }, []);

  const deleteField = useCallback((id: string) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
    setSelectedId((prev) => (prev === id ? null : prev));
  }, []);

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!currentPageObj) return;
    if (e.target !== e.currentTarget) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.min(0.86, Math.max(0.015, (e.clientX - rect.left) / rect.width));
    const yPct = Math.min(0.95, Math.max(0.015, (e.clientY - rect.top) / rect.height));

    const newField: FormTextField = {
      id: `fld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      pageIndex: activePage,
      xPct,
      yPct,
      widthPct: Math.min(0.32, Math.max(0.16, 0.96 - xPct)),
      text: "",
      fontSize: defaultFontSize,
      color: defaultColor,
      whiteout: defaultWhiteout,
    };

    setFields((prev) => [...prev, newField]);
    setSelectedId(newField.id);
    setErrorMessage(null);
  };

  const startFieldDrag = (
    e: React.PointerEvent<HTMLButtonElement>,
    field: FormTextField
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedId(field.id);
    dragRef.current = {
      fieldId: field.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originXPct: field.xPct,
      originYPct: field.yPct,
    };
  };

  const moveFieldDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    const container = pageContainerRef.current;
    if (!drag || !container) return;

    const rect = container.getBoundingClientRect();
    const dxPct = (e.clientX - drag.startClientX) / rect.width;
    const dyPct = (e.clientY - drag.startClientY) / rect.height;

    const nextX = Math.min(0.92, Math.max(0.01, drag.originXPct + dxPct));
    const nextY = Math.min(0.96, Math.max(0.01, drag.originYPct + dyPct));
    updateField(drag.fieldId, { xPct: nextX, yPct: nextY });
  };

  const endFieldDrag = () => {
    dragRef.current = null;
  };

  const handleEnableChromePack = () => {
    setErrorMessage(null);
    setDownloadProgress({
      percent: 5,
      message: `Downloading Chrome ${sourceLang.isoCode.toUpperCase()} → ${targetIso.toUpperCase()} pack...`,
    });
    void warmupChromeTranslator(sourceLang.isoCode, targetIso, (p) =>
      setDownloadProgress(p)
    )
      .then(async () => {
        const updatedCap = await detectTranslationCapability(
          sourceLang.isoCode,
          targetIso
        );
        setCapability(updatedCap);
        setDownloadProgress(null);
        setStatusMessage("Chrome on-device translation pack ready — unlimited forever.");
      })
      .catch((err) => {
        setDownloadProgress(null);
        setErrorMessage(
          err instanceof Error ? err.message : "Could not download Chrome language pack."
        );
      });
  };

  const handleEnableWasmFallback = async () => {
    setErrorMessage(null);
    setDownloadProgress({ percent: 1, message: "Starting offline AI translator download..." });
    try {
      await preloadWasmTranslator((prog) => setDownloadProgress(prog));
      const updatedCap = await detectTranslationCapability(sourceLang.isoCode, targetIso);
      setCapability(updatedCap);
      setStatusMessage("Offline AI model cached locally. Unlimited translation is ready.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not load offline translation model."
      );
    } finally {
      setDownloadProgress(null);
    }
  };

  const warmChromeOnClickIfNeeded = () => {
    if (
      autoTranslate &&
      sourceLang.isoCode !== targetIso &&
      capability?.needsChromeActivation
    ) {
      setDownloadProgress({
        percent: 5,
        message: `Caching Chrome ${sourceLang.isoCode.toUpperCase()} → ${targetIso.toUpperCase()} pack...`,
      });
      void warmupChromeTranslator(sourceLang.isoCode, targetIso, (p) =>
        setDownloadProgress(p)
      )
        .then(async () => {
          const updated = await detectTranslationCapability(
            sourceLang.isoCode,
            targetIso
          );
          setCapability(updated);
          setDownloadProgress(null);
        })
        .catch(() => {
          setDownloadProgress(null);
        });
    }
  };

  const translateIfEnabled = useCallback(
    async (spokenRaw: string): Promise<string> => {
      const activeAutoTranslate = autoTranslateRef.current;
      const activeTargetIso = targetIsoRef.current;
      const shouldTranslate = activeAutoTranslate && sourceLang.isoCode !== activeTargetIso;
      if (!shouldTranslate) return spokenRaw;

      setTranslating(true);
      setErrorMessage(null);
      try {
        const result = await translateOnDevice({
          text: spokenRaw,
          sourceIso: sourceLang.isoCode,
          targetIso: activeTargetIso,
          allowWasmFallback: capability?.kind === "wasm-ready",
          onProgress: (p) => setDownloadProgress(p),
        });
        const cap = await detectTranslationCapability(sourceLang.isoCode, activeTargetIso);
        setCapability(cap);
        return result.translatedText;
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? `${err.message} (Inserted your original spoken text so nothing was lost.)`
            : "Translation unavailable; inserted original spoken text."
        );
        return spokenRaw;
      } finally {
        setTranslating(false);
        setDownloadProgress(null);
      }
    },
    [sourceLang.isoCode, capability?.kind]
  );

  // Voice into PDF/Image field
  const toggleVoiceForPdfField = (overrideFieldId?: string) => {
    const controller = speechControllerRef.current;
    if (!controller) return;

    if (speechStatus === "listening") {
      controller.stop();
      return;
    }

    let targetFieldId = overrideFieldId ?? selectedId;
    if (!targetFieldId && doc) {
      const quickField: FormTextField = {
        id: `fld-${Date.now()}`,
        pageIndex: activePage,
        xPct: 0.08,
        yPct: 0.16,
        widthPct: 0.35,
        text: "",
        fontSize: defaultFontSize,
        color: defaultColor,
        whiteout: defaultWhiteout,
      };
      setFields((prev) => [...prev, quickField]);
      setSelectedId(quickField.id);
      targetFieldId = quickField.id;
    }

    if (!targetFieldId) return;
    setErrorMessage(null);
    warmChromeOnClickIfNeeded();

    const initialId = targetFieldId;
    selectedIdRef.current = initialId;
    controller.start({
      lang: speechLang,
      continuous: true,
      onFinal: (spoken) => {
        const activeId = selectedIdRef.current ?? initialId;
        void translateIfEnabled(spoken).then((finalOut) => {
          setFields((prev) =>
            prev.map((f) =>
              f.id === activeId
                ? { ...f, text: f.text ? `${f.text} ${finalOut}` : finalOut }
                : f
            )
          );
        });
      },
      onInterim: (text) => setInterimText(text),
      onStatusChange: (status) => setSpeechStatus(status),
      onError: (msg) => setErrorMessage(msg),
    });
  };

  // Spreadsheet cell update & voice
  const updateSpreadsheetCell = (rowIdx: number, colIdx: number, value: string) => {
    setSpreadsheet((prev) => {
      if (!prev) return prev;
      const nextSheets = prev.sheets.map((sheet, idx) => {
        if (idx !== activeSheetIdx) return sheet;
        const nextRows = sheet.rows.map((r, rIdx) => {
          if (rIdx !== rowIdx) return r;
          const nextRow = [...r];
          nextRow[colIdx] = value;
          return nextRow;
        });
        return { ...sheet, rows: nextRows };
      });
      return { ...prev, sheets: nextSheets };
    });
  };

  const toggleVoiceForSpreadsheetCell = () => {
    const controller = speechControllerRef.current;
    if (!controller) return;
    if (speechStatus === "listening") {
      controller.stop();
      return;
    }

    setErrorMessage(null);
    warmChromeOnClickIfNeeded();

    controller.start({
      lang: speechLang,
      continuous: true,
      onFinal: (spoken) => {
        const { row, col } = selectedCellRef.current;
        const sheetTargetIdx = activeSheetIdxRef.current;
        void translateIfEnabled(spoken).then((finalOut) => {
          setSpreadsheet((prev) => {
            if (!prev) return prev;
            const nextSheets = prev.sheets.map((sheet, idx) => {
              if (idx !== sheetTargetIdx) return sheet;
              const nextRows = sheet.rows.map((r, rIdx) => {
                if (rIdx !== row) return r;
                const nextRow = [...r];
                const cur = nextRow[col] ?? "";
                nextRow[col] = cur ? `${cur} ${finalOut}` : finalOut;
                return nextRow;
              });
              return { ...sheet, rows: nextRows };
            });
            return { ...prev, sheets: nextSheets };
          });
        });
      },
      onInterim: (text) => setInterimText(text),
      onStatusChange: (status) => setSpeechStatus(status),
      onError: (msg) => setErrorMessage(msg),
    });
  };

  // Word (.docx) cursor save & voice insert
  const captureWordSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (docxContainerRef.current?.contains(range.commonAncestorContainer)) {
      savedWordRangeRef.current = range.cloneRange();
    }
  };

  const insertTextIntoWordCursor = (text: string) => {
    const container = docxContainerRef.current;
    if (!container) return;

    const createSafeSpan = (content: string) => {
      const span = document.createElement("span");
      span.setAttribute("data-localdesk-insert", "true");
      // Override legacy Bijoy ANSI fonts (e.g. SutonnyMJ) so English & Unicode Bangla never turn into garbled glyphs
      span.style.fontFamily = '"Noto Sans Bengali", "Plus Jakarta Sans", Arial, sans-serif';
      span.textContent = content;
      return span;
    };

    container.focus();
    const sel = window.getSelection();
    if (
      sel &&
      savedWordRangeRef.current &&
      container.contains(savedWordRangeRef.current.commonAncestorContainer)
    ) {
      sel.removeAllRanges();
      sel.addRange(savedWordRangeRef.current);
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const spanNode = createSafeSpan(text);
      range.insertNode(spanNode);
      range.setStartAfter(spanNode);
      range.collapse(true);
      savedWordRangeRef.current = range.cloneRange();
      return;
    }

    const p = document.createElement("p");
    p.appendChild(createSafeSpan(text));
    container.appendChild(p);
  };

  const toggleVoiceForWord = () => {
    const controller = speechControllerRef.current;
    if (!controller) return;
    if (speechStatus === "listening") {
      controller.stop();
      return;
    }

    setErrorMessage(null);
    warmChromeOnClickIfNeeded();

    controller.start({
      lang: speechLang,
      continuous: true,
      onFinal: (spoken) => {
        void translateIfEnabled(spoken).then((finalOut) => {
          insertTextIntoWordCursor(`${finalOut} `);
        });
      },
      onInterim: (text) => setInterimText(text),
      onStatusChange: (status) => setSpeechStatus(status),
      onError: (msg) => setErrorMessage(msg),
    });
  };

  // Exports
  const handleExportPdf = async () => {
    if (!doc) return;
    setExporting("pdf");
    setErrorMessage(null);
    try {
      const bytes = await exportFilledPdfBytes(doc, fields);
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      const baseName = doc.fileName.replace(/\.(pdf|png|jpe?g|webp)$/i, "");
      triggerBlobDownload(blob, `${baseName}-filled.pdf`);
      setStatusMessage("Filled PDF downloaded cleanly with intact Bengali & English fonts.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "PDF export failed.");
    } finally {
      setExporting(null);
    }
  };

  const handleExportPng = async () => {
    if (!doc) return;
    setExporting("png");
    setErrorMessage(null);
    try {
      const blob = await exportFilledPagePngBlob(doc, activePage, fields);
      const baseName = doc.fileName.replace(/\.(pdf|png|jpe?g|webp)$/i, "");
      triggerBlobDownload(blob, `${baseName}-page-${activePage + 1}.png`);
      setStatusMessage(`Page ${activePage + 1} exported as crisp PNG.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "PNG export failed.");
    } finally {
      setExporting(null);
    }
  };

  const handleExportXlsx = async () => {
    if (!spreadsheet) return;
    setExporting("xlsx");
    try {
      const blob = await exportSpreadsheetToXlsxBlob(spreadsheet);
      const base = spreadsheet.fileName.replace(/\.(xlsx|xls|csv)$/i, "");
      triggerBlobDownload(blob, `${base}-filled.xlsx`);
      setStatusMessage("Edited Excel (.xlsx) workbook downloaded.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Excel export failed.");
    } finally {
      setExporting(null);
    }
  };

  const handleExportCsv = () => {
    if (!spreadsheet || !currentSheet) return;
    const blob = exportSheetToCsvBlob(currentSheet);
    const base = spreadsheet.fileName.replace(/\.(xlsx|xls|csv)$/i, "");
    triggerBlobDownload(blob, `${base}-${currentSheet.name}.csv`);
    setStatusMessage("UTF-8 CSV downloaded (Bengali-safe for Excel).");
  };

  const handleExportWordDoc = async () => {
    if (!wordDoc || !docxContainerRef.current) return;
    setExporting("docx");
    setErrorMessage(null);
    try {
      const base = wordDoc.fileName.replace(/\.docx$/i, "");
      const blob = await exportNativeDocxBlob(
        wordDoc.workingBuffer,
        docxContainerRef.current
      );
      triggerBlobDownload(blob, `${base}-filled.docx`);
      setStatusMessage("Native Word (.docx) downloaded with original layout & edits intact.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "DOCX export failed.");
    } finally {
      setExporting(null);
    }
  };

  const handleWorkspaceDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDraggingFile(true);
  };

  const handleWorkspaceDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleWorkspaceDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingFile(false);
    }
  };

  const handleWorkspaceDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFileLoad(file);
  };

  const previewScale = renderedWidth / 800;

  return (
    <div
      onDragEnter={handleWorkspaceDragEnter}
      onDragOver={handleWorkspaceDragOver}
      onDragLeave={handleWorkspaceDragLeave}
      onDrop={handleWorkspaceDrop}
      className="relative space-y-4"
    >
      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-4 z-50 flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-accent bg-background/90 backdrop-blur-md">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-white shadow-lg">
            <Upload className="h-8 w-8" strokeWidth={2} aria-hidden="true" />
          </div>
          <p className="mt-4 text-lg font-bold text-foreground">
            Drop your file anywhere to open
          </p>
          <p className="mt-1 text-xs font-medium text-foreground-muted">
            PDF, Word (.docx), Excel (.xlsx / .csv), JPG, PNG, or WebP — 100% local
          </p>
        </div>
      )}
      {!speechSupported && (
        <BrowserSupportBanner
          variant="warning"
          title="Voice dictation requires Chrome or Edge"
          message="Your current browser does not expose the Web Speech API. You can still upload PDF, Word, Excel, or image files, type manually, and export — or open in Chrome/Edge for voice input."
        />
      )}

      {/* Sleek Single-Row Studio Ribbon */}
      <div className="studio-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="form-speech-lang" className="sr-only">
              Spoken Language
            </label>
            <select
              id="form-speech-lang"
              value={speechLang}
              onChange={(e) => {
                if (speechStatus === "listening") speechControllerRef.current?.stop();
                setSpeechLang(e.target.value);
              }}
              className="h-9 rounded-xl border border-border bg-surface-subtle/70 px-3 text-xs font-semibold text-foreground hover:border-border-strong sm:text-sm"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.speechCode} value={lang.speechCode}>
                  {lang.nativeName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setAutoTranslate((prev) => !prev)}
              aria-pressed={autoTranslate}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                autoTranslate
                  ? "border-accent-soft-border bg-accent-soft text-accent"
                  : "border-border bg-surface text-foreground-muted hover:text-foreground"
              }`}
            >
              <Languages className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              <span>{autoTranslate ? "Translate ON" : "Same Lang"}</span>
            </button>

            {autoTranslate && (
              <>
                <label htmlFor="form-target-lang" className="sr-only">
                  Write onto Form in
                </label>
                <select
                  id="form-target-lang"
                  value={targetIso}
                  onChange={(e) => setTargetIso(e.target.value)}
                  className="h-9 rounded-xl border border-border bg-surface-subtle/70 px-3 text-xs font-semibold text-foreground hover:border-border-strong sm:text-sm"
                >
                  {TARGET_TRANSLATION_LANGUAGES.map((lang) => (
                    <option key={lang.isoCode} value={lang.isoCode}>
                      → {lang.label}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {mode === "pdf-image" && (
              <div className="flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle/60 px-2.5 py-1.5">
                <span className="mr-1 text-[11px] font-semibold text-foreground-muted">Ink</span>
                {INK_COLORS.map((swatch) => {
                  const active = (selectedField?.color ?? defaultColor) === swatch.value;
                  return (
                    <button
                      key={swatch.value}
                      type="button"
                      aria-label={swatch.label}
                      title={swatch.label}
                      onClick={() => {
                        setDefaultColor(swatch.value);
                        if (selectedField) updateField(selectedField.id, { color: swatch.value });
                      }}
                      className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-transform ${
                        active ? "scale-110 border-accent" : "border-transparent"
                      }`}
                      style={{ backgroundColor: swatch.value }}
                    >
                      {active && <Check className="h-3 w-3 text-white" strokeWidth={2.8} />}
                    </button>
                  );
                })}
              </div>
            )}

            {autoTranslate && sourceLang.isoCode !== targetIso && capability?.needsChromeActivation && (
              <button
                type="button"
                disabled={Boolean(downloadProgress)}
                onClick={handleEnableChromePack}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
              >
                {downloadProgress ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>{downloadProgress.percent}%</span>
                  </>
                ) : (
                  <span>Enable Chrome Pack</span>
                )}
              </button>
            )}

            {autoTranslate && sourceLang.isoCode !== targetIso && capability?.needsOptInDownload && (
              <button
                type="button"
                disabled={Boolean(downloadProgress)}
                onClick={handleEnableWasmFallback}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-60"
              >
                {downloadProgress ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>{downloadProgress.percent}%</span>
                  </>
                ) : (
                  <span>Download Local AI</span>
                )}
              </button>
            )}
          </div>
        </div>

        {downloadProgress && (
          <div className="border-t border-border bg-accent-soft/50 px-4 py-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-accent">
              <span>{downloadProgress.message}</span>
              <span className="font-mono">{downloadProgress.percent}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-border">
              <div
                className="h-full bg-accent transition-all duration-150"
                style={{ width: `${downloadProgress.percent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Feedback Alerts */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive-border bg-destructive-soft px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && !errorMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-success-border bg-success-soft px-4 py-2.5 text-sm font-medium text-success"
        >
          <Check className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.xlsx,.xls,.csv,image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFileLoad(file);
          e.target.value = "";
        }}
      />

      {/* MODE 0: Universal Empty Dropzone */}
      {mode === "empty" && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFileLoad(file);
          }}
          className="studio-elevated dot-surface flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center transition-colors"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md">
            {loadingDoc ? (
              <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-7 w-7" strokeWidth={1.9} aria-hidden="true" />
            )}
          </div>

          <h2 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Drop any PDF, Word, Excel, CSV, or Form Photo
          </h2>
          <p className="mt-2 max-w-lg text-sm text-foreground-muted">
            Click any cell or line, speak in Bangla or 100+ languages, translate on-device
            if needed, and export — 100% locally in your browser.
          </p>

          <div className="mt-4 flex flex-wrap justify-center gap-1.5 font-mono text-[11px] font-semibold text-foreground-muted">
            <span className="rounded-md border border-border bg-surface px-2.5 py-0.5">PDF</span>
            <span className="rounded-md border border-border bg-surface px-2.5 py-0.5">DOCX (Word)</span>
            <span className="rounded-md border border-border bg-surface px-2.5 py-0.5">XLSX / CSV</span>
            <span className="rounded-md border border-border bg-surface px-2.5 py-0.5">JPG / PNG / WebP</span>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={loadingDoc}
              onClick={() => fileInputRef.current?.click()}
              className="btn-accent-glow inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white transition-all hover:bg-accent-hover disabled:opacity-60"
            >
              <FileText className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Choose File</span>
            </button>
            <button
              type="button"
              disabled={loadingDoc}
              onClick={handleLoadSample}
              className="studio-card inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-accent" strokeWidth={2} aria-hidden="true" />
              <span>Try Sample Demo Form</span>
            </button>
          </div>
        </div>
      )}

      {/* MODE 1: PDF & Image Interactive Canvas Editor (with Inline Typing + Floating Speak/Whiteout Bar!) */}
      {mode === "pdf-image" && doc && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="studio-elevated rounded-2xl lg:col-span-8">
            <div className="sticky top-[60px] z-30 flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-border bg-surface/95 px-4 py-2.5 backdrop-blur-md">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground sm:text-sm">
                <FileText className="h-4 w-4 text-accent" strokeWidth={2} aria-hidden="true" />
                <span className="max-w-[180px] truncate sm:max-w-[280px]">{doc.fileName}</span>
              </div>

              <div className="flex items-center gap-2">
                {doc.pages.length > 1 && (
                  <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface p-0.5">
                    <button
                      type="button"
                      disabled={activePage === 0}
                      aria-label="Previous page"
                      onClick={() => {
                        setActivePage((p) => Math.max(0, p - 1));
                        setSelectedId(null);
                      }}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-foreground hover:bg-surface-subtle disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="px-1.5 font-mono text-xs font-semibold">
                      {activePage + 1}/{doc.pages.length}
                    </span>
                    <button
                      type="button"
                      disabled={activePage >= doc.pages.length - 1}
                      aria-label="Next page"
                      onClick={() => {
                        setActivePage((p) => Math.min(doc.pages.length - 1, p + 1));
                        setSelectedId(null);
                      }}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-foreground hover:bg-surface-subtle disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Another</span>
                </button>
              </div>
            </div>

            {currentPageObj && (
              <div className="dot-surface p-3 sm:p-5">
                <div
                  ref={pageContainerRef}
                  onClick={handleStageClick}
                  className="relative mx-auto w-full select-none overflow-visible rounded-lg bg-white shadow-xl ring-1 ring-black/10"
                  style={{
                    aspectRatio: `${currentPageObj.widthPx} / ${currentPageObj.heightPx}`,
                    cursor: "crosshair",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={currentPageObj.dataUrl}
                    alt={`Form page ${activePage + 1}`}
                    draggable={false}
                    className="pointer-events-none h-full w-full rounded-lg object-contain"
                  />

                  {pageFields.map((field) => {
                    const isSelected = field.id === selectedId;
                    const scaledPx = Math.max(9, field.fontSize * previewScale);
                    const isAboveTop = field.yPct < 0.08;

                    return (
                      <div
                        key={field.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(field.id);
                        }}
                        style={{
                          left: `${field.xPct * 100}%`,
                          top: `${field.yPct * 100}%`,
                          width: `${field.widthPct * 100}%`,
                        }}
                        className={`group absolute rounded transition-colors ${
                          isSelected
                            ? "z-30 ring-1.5 ring-accent"
                            : "z-10 hover:ring-1 hover:ring-accent/70"
                        } ${
                          field.whiteout
                            ? "bg-white px-1 py-0.5 shadow-2xs"
                            : isSelected
                            ? "bg-blue-50/55 px-1 py-0.5"
                            : "bg-transparent px-1 py-0.5"
                        }`}
                      >
                        {/* Floating Mini Action Bar right on the active field */}
                        {isSelected && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className={`absolute left-0 z-40 flex items-center gap-1 rounded-lg border border-border bg-surface p-1 shadow-lg ${
                              isAboveTop ? "top-full mt-1.5" : "bottom-full mb-1.5"
                            }`}
                          >
                            <button
                              type="button"
                              aria-label="Drag to reposition text field"
                              title="Drag to move"
                              onPointerDown={(e) => startFieldDrag(e, field)}
                              onPointerMove={moveFieldDrag}
                              onPointerUp={endFieldDrag}
                              onPointerCancel={endFieldDrag}
                              className="inline-flex h-6 w-6 touch-none items-center justify-center rounded bg-surface-subtle text-foreground-secondary hover:text-foreground cursor-grab active:cursor-grabbing"
                            >
                              <Move className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>

                            <button
                              type="button"
                              disabled={!speechSupported || translating}
                              onClick={() => toggleVoiceForPdfField(field.id)}
                              className={`inline-flex h-6 items-center gap-1 rounded px-2 text-[11px] font-semibold text-white ${
                                speechStatus === "listening"
                                  ? "bg-destructive"
                                  : "bg-accent hover:bg-accent-hover"
                              }`}
                            >
                              {speechStatus === "listening" ? (
                                <MicOff className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <Mic className="h-3 w-3" aria-hidden="true" />
                              )}
                              <span>{speechStatus === "listening" ? "Stop" : "Speak"}</span>
                            </button>

                            <button
                              type="button"
                              title="Cover old printed text with white background"
                              aria-pressed={Boolean(field.whiteout)}
                              onClick={() => {
                                const next = !field.whiteout;
                                setDefaultWhiteout(next);
                                updateField(field.id, { whiteout: next });
                              }}
                              className={`inline-flex h-6 items-center gap-1 rounded px-1.5 text-[11px] font-semibold ${
                                field.whiteout
                                  ? "bg-primary text-on-primary"
                                  : "bg-surface-subtle text-foreground-secondary hover:text-foreground"
                              }`}
                            >
                              <Eraser className="h-3 w-3" aria-hidden="true" />
                              <span className="hidden sm:inline">Cover</span>
                            </button>

                            <button
                              type="button"
                              title="Insert checkmark ✓"
                              onClick={() =>
                                updateField(field.id, {
                                  text: field.text ? `${field.text} ✓` : "✓",
                                })
                              }
                              className="inline-flex h-6 items-center justify-center rounded bg-surface-subtle px-1.5 text-[11px] font-bold text-success hover:bg-success-soft"
                            >
                              ✓
                            </button>

                            <button
                              type="button"
                              aria-label="Decrease font size"
                              onClick={() =>
                                updateField(field.id, {
                                  fontSize: Math.max(9, field.fontSize - 1),
                                })
                              }
                              className="inline-flex h-6 w-6 items-center justify-center rounded bg-surface-subtle text-foreground-secondary hover:text-foreground"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              aria-label="Increase font size"
                              onClick={() =>
                                updateField(field.id, {
                                  fontSize: Math.min(30, field.fontSize + 1),
                                })
                              }
                              className="inline-flex h-6 w-6 items-center justify-center rounded bg-surface-subtle text-foreground-secondary hover:text-foreground"
                            >
                              <Plus className="h-3 w-3" />
                            </button>

                            <button
                              type="button"
                              aria-label="Delete box"
                              onClick={() => deleteField(field.id)}
                              className="inline-flex h-6 w-6 items-center justify-center rounded text-destructive hover:bg-destructive-soft"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        )}

                        {/* Direct Inline Editable Text Input right on the form! */}
                        {isSelected ? (
                          <input
                            type="text"
                            autoFocus
                            value={field.text}
                            onChange={(e) =>
                              updateField(field.id, { text: e.target.value })
                            }
                            placeholder="Type or click Speak..."
                            className="w-full bg-transparent font-sans leading-[1.35] focus:outline-none"
                            style={{
                              fontSize: `${scaledPx}px`,
                              color: field.color,
                              fontWeight: field.bold ? 700 : 500,
                            }}
                          />
                        ) : (
                          <div
                            className="min-h-[1.2em] whitespace-pre-wrap break-words font-sans leading-[1.35]"
                            style={{
                              fontSize: `${scaledPx}px`,
                              color: field.color,
                              fontWeight: field.bold ? 700 : 500,
                            }}
                          >
                            {field.text || (
                              <span className="text-[11px] italic text-slate-400">
                                Click to type...
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Inspector Sidebar */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="studio-card rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-foreground">Field Inspector</h2>
                <button
                  type="button"
                  onClick={() => {
                    const newField: FormTextField = {
                      id: `fld-${Date.now()}`,
                      pageIndex: activePage,
                      xPct: 0.08,
                      yPct: Math.min(0.85, 0.16 + pageFields.length * 0.07),
                      widthPct: 0.35,
                      text: "",
                      fontSize: defaultFontSize,
                      color: defaultColor,
                      whiteout: defaultWhiteout,
                    };
                    setFields((prev) => [...prev, newField]);
                    setSelectedId(newField.id);
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-surface-subtle px-2.5 text-xs font-semibold text-foreground-secondary hover:text-foreground"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Box</span>
                </button>
              </div>

              {selectedField ? (
                <div className="mt-4 space-y-4">
                  <button
                    type="button"
                    disabled={!speechSupported || translating}
                    onClick={() => toggleVoiceForPdfField(selectedField.id)}
                    className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition-all disabled:opacity-50 ${
                      speechStatus === "listening"
                        ? "bg-destructive"
                        : "btn-accent-glow bg-accent hover:bg-accent-hover"
                    }`}
                  >
                    {translating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Translating on-device...</span>
                      </>
                    ) : speechStatus === "listening" ? (
                      <>
                        <MicOff className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        <span>Stop Listening</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        <span>
                          {autoTranslate && sourceLang.isoCode !== targetIso
                            ? `Speak (${sourceLang.isoCode.toUpperCase()} → ${targetIso.toUpperCase()})`
                            : `Speak into Field (${sourceLang.isoCode.toUpperCase()})`}
                        </span>
                      </>
                    )}
                  </button>

                  {interimText && (
                    <p className="rounded-lg bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent">
                      Hearing: “{interimText}”
                    </p>
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="selected-field-text"
                      className="text-xs font-semibold text-foreground-muted"
                    >
                      Field Text (Multi-line / Edit)
                    </label>
                    <textarea
                      id="selected-field-text"
                      rows={3}
                      value={selectedField.text}
                      onChange={(e) =>
                        updateField(selectedField.id, { text: e.target.value })
                      }
                      placeholder="Speak above or type directly in Bangla / English..."
                      className="w-full rounded-xl border border-border bg-surface-subtle/50 px-3 py-2.5 text-sm text-foreground placeholder:text-foreground-muted focus:border-accent focus:bg-surface"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="field-font-size"
                        className="flex justify-between text-[11px] font-semibold text-foreground-muted"
                      >
                        <span>Size</span>
                        <span className="font-mono text-foreground">{selectedField.fontSize}px</span>
                      </label>
                      <input
                        id="field-font-size"
                        type="range"
                        min={9}
                        max={30}
                        value={selectedField.fontSize}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          setDefaultFontSize(next);
                          updateField(selectedField.id, { fontSize: next });
                        }}
                        className="w-full accent-accent"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="field-box-width"
                        className="flex justify-between text-[11px] font-semibold text-foreground-muted"
                      >
                        <span>Width</span>
                        <span className="font-mono text-foreground">
                          {Math.round(selectedField.widthPct * 100)}%
                        </span>
                      </label>
                      <input
                        id="field-box-width"
                        type="range"
                        min={12}
                        max={92}
                        value={Math.round(selectedField.widthPct * 100)}
                        onChange={(e) =>
                          updateField(selectedField.id, {
                            widthPct: Number(e.target.value) / 100,
                          })
                        }
                        className="w-full accent-accent"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={Boolean(selectedField.bold)}
                        onClick={() =>
                          updateField(selectedField.id, { bold: !selectedField.bold })
                        }
                        className={`inline-flex h-9 items-center rounded-lg border px-3 text-xs font-bold transition-colors ${
                          selectedField.bold
                            ? "border-accent-soft-border bg-accent-soft text-accent"
                            : "border-border bg-surface-subtle text-foreground-secondary"
                        }`}
                      >
                        Bold
                      </button>

                      <button
                        type="button"
                        aria-pressed={Boolean(selectedField.whiteout)}
                        onClick={() => {
                          const next = !selectedField.whiteout;
                          setDefaultWhiteout(next);
                          updateField(selectedField.id, { whiteout: next });
                        }}
                        className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                          selectedField.whiteout
                            ? "border-primary bg-primary text-on-primary"
                            : "border-border bg-surface-subtle text-foreground-secondary"
                        }`}
                      >
                        <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Whiteout</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteField(selectedField.id)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-destructive-border bg-destructive-soft px-2.5 text-xs font-semibold text-destructive hover:opacity-90"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-3 rounded-xl border border-dashed border-border bg-surface-subtle/50 p-4 text-xs leading-relaxed text-foreground-muted">
                  Click anywhere on the form to place a slim box. Turn on <strong>Whiteout</strong> to cleanly cover existing text on pre-filled forms.
                </p>
              )}
            </div>

            <div className="studio-card rounded-2xl p-4 sm:p-5">
              <h2 className="text-sm font-bold text-foreground">Export</h2>
              <div className="mt-3 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={handleExportPdf}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {exporting === "pdf" ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>Download Filled PDF</span>
                </button>

                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={handleExportPng}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-60"
                >
                  {exporting === "png" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileImage className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>Download Page {activePage + 1} as PNG</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* MODE 2: Excel / CSV Interactive Voice Spreadsheet */}
      {mode === "spreadsheet" && spreadsheet && currentSheet && (
        <div className="studio-elevated rounded-2xl">
          <div className="sticky top-[60px] z-30 flex flex-wrap items-center justify-between gap-2.5 rounded-t-2xl border-b border-border bg-surface/95 px-4 py-3 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-4 w-4 text-success" aria-hidden="true" />
              <span className="max-w-[200px] truncate text-sm font-bold text-foreground">
                {spreadsheet.fileName}
              </span>
              <span className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-xs font-bold text-accent">
                Cell {colIndexToLetter(selectedCell.col)}
                {selectedCell.row + 1}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExportXlsx()}
                disabled={exporting !== null}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-on-primary hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download .XLSX</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-subtle"
              >
                <span>.CSV</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground-muted hover:text-foreground"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Replace</span>
              </button>
            </div>
          </div>

          {interimText && (
            <div className="border-b border-border bg-accent-soft px-4 py-1.5 text-xs font-medium text-accent">
              Hearing: “{interimText}”
            </div>
          )}

          <div className="max-h-[540px] overflow-auto bg-surface">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 bg-surface-subtle">
                <tr>
                  <th className="w-11 border-b border-r border-border px-2 py-2 text-center font-mono text-[11px] font-semibold text-foreground-muted">
                    #
                  </th>
                  {(currentSheet.rows[0] ?? []).map((_, cIdx) => (
                    <th
                      key={cIdx}
                      className={`min-w-[140px] border-b border-r border-border px-3 py-2 font-mono text-[11px] font-semibold ${
                        selectedCell.col === cIdx
                          ? "bg-accent-soft text-accent"
                          : "text-foreground-muted"
                      }`}
                    >
                      {colIndexToLetter(cIdx)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {currentSheet.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    <td
                      className={`border-b border-r border-border px-2 py-1.5 text-center font-mono text-[11px] font-semibold ${
                        selectedCell.row === rIdx
                          ? "bg-accent-soft text-accent"
                          : "bg-surface-subtle/50 text-foreground-muted"
                      }`}
                    >
                      {rIdx + 1}
                    </td>
                    {row.map((cell, cIdx) => {
                      const isSel =
                        selectedCell.row === rIdx && selectedCell.col === cIdx;
                      return (
                        <td
                          key={cIdx}
                          className={`border-b border-r border-border p-0 ${
                            isSel ? "ring-2 ring-inset ring-accent" : ""
                          }`}
                        >
                          <input
                            type="text"
                            value={cell}
                            onFocus={() => setSelectedCell({ row: rIdx, col: cIdx })}
                            onChange={(e) =>
                              updateSpreadsheetCell(rIdx, cIdx, e.target.value)
                            }
                            className="h-9 w-full bg-transparent px-2.5 text-sm text-foreground focus:outline-none"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Sheet Tabs & Add Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-subtle/60 px-4 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {spreadsheet.sheets.map((s, idx) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => {
                    setActiveSheetIdx(idx);
                    setSelectedCell({ row: 0, col: 0 });
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    idx === activeSheetIdx
                      ? "bg-surface text-foreground shadow-xs ring-1 ring-border"
                      : "text-foreground-muted hover:text-foreground"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setSpreadsheet((prev) => {
                  if (!prev) return prev;
                  const nextSheets = prev.sheets.map((s, idx) => {
                    if (idx !== activeSheetIdx) return s;
                    const cols = s.rows[0]?.length ?? 6;
                    return { ...s, rows: [...s.rows, Array.from({ length: cols }, () => "")] };
                  });
                  return { ...prev, sheets: nextSheets };
                });
              }}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-foreground-secondary hover:text-foreground"
            >
              <Plus className="h-3 w-3" />
              <span>Add Row</span>
            </button>
          </div>
        </div>
      )}

      {/* MODE 3: Word (.docx) Direct Voice Editor */}
      {mode === "word" && wordDoc && (
        <div className="studio-elevated rounded-2xl">
          <div className="sticky top-[60px] z-30 flex flex-wrap items-center justify-between gap-2.5 rounded-t-2xl border-b border-border bg-surface/95 px-4 py-3 backdrop-blur-md">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <FileText className="h-4 w-4 text-accent" aria-hidden="true" />
              <span className="max-w-[220px] truncate">{wordDoc.fileName}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={exporting !== null}
                onClick={() => void handleExportWordDoc()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-60"
              >
                {exporting === "docx" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Download .DOCX</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-subtle"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print / PDF</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground-muted hover:text-foreground"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Replace</span>
              </button>
            </div>
          </div>

          {interimText && (
            <div className="border-b border-border bg-accent-soft px-4 py-1.5 text-xs font-medium text-accent">
              Hearing: “{interimText}”
            </div>
          )}

          <div className="dot-surface overflow-x-auto rounded-b-2xl p-4 sm:p-6">
            <div
              ref={docxContainerRef}
              onKeyUp={captureWordSelection}
              onMouseUp={captureWordSelection}
              className="docx-print-target mx-auto min-h-[520px] max-w-[840px] rounded-lg bg-white p-4 text-slate-900 shadow-xl ring-1 ring-black/10 focus:outline-none sm:p-6"
            />
          </div>
        </div>
      )}

      {/* Always-Visible Compact Floating Voice + Translate Dock */}
      {mode !== "empty" && (
        <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-1.5">
          {interimText && (
            <div className="max-w-[260px] rounded-lg border border-accent-soft-border bg-surface px-3 py-1.5 text-[11px] font-semibold text-accent shadow-md">
              “{interimText}”
            </div>
          )}

          <div className="flex items-center gap-1 rounded-full border border-border bg-surface/95 p-1 shadow-lg backdrop-blur-md">
            <button
              type="button"
              aria-pressed={autoTranslate}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                const next = !autoTranslate;
                setAutoTranslate(next);
                autoTranslateRef.current = next;
                if (next && sourceLang.isoCode !== targetIso && capability?.needsChromeActivation) {
                  warmChromeOnClickIfNeeded();
                }
              }}
              title="Toggle on-device translation"
              className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
                autoTranslate
                  ? "border border-accent-soft-border bg-accent-soft text-accent"
                  : "border border-border bg-surface-subtle text-foreground-muted hover:text-foreground"
              }`}
            >
              <Languages className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
              <span>
                {autoTranslate
                  ? `${sourceLang.isoCode.toUpperCase()}→${targetIso.toUpperCase()}`
                  : sourceLang.isoCode.toUpperCase()}
              </span>
            </button>

            <button
              type="button"
              disabled={!speechSupported || translating}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                if (mode === "word") toggleVoiceForWord();
                else if (mode === "spreadsheet") toggleVoiceForSpreadsheetCell();
                else toggleVoiceForPdfField();
              }}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-white transition-all disabled:opacity-50 ${
                speechStatus === "listening"
                  ? "bg-destructive hover:opacity-95"
                  : "bg-accent hover:bg-accent-hover"
              }`}
            >
              {translating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>...</span>
                </>
              ) : speechStatus === "listening" ? (
                <>
                  <MicOff className="h-3.5 w-3.5" strokeWidth={2.1} aria-hidden="true" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" strokeWidth={2.1} aria-hidden="true" />
                  <span>Speak</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
