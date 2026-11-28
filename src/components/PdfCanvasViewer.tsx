import React, { useEffect, useRef, useState } from 'react';
import { Download, FileText, Loader2, AlertCircle } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';

interface PdfCanvasViewerProps {
  url: string;
  downloadUrl: string;
  fileName?: string;
  zoom: number;
  workerSrc: string;
  authToken?: string;
  onPagesLoaded?: (numPages: number) => void;
}

export const PdfCanvasViewer: React.FC<PdfCanvasViewerProps> = ({
  url,
  downloadUrl,
  fileName,
  zoom,
  workerSrc,
  authToken,
  onPagesLoaded,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pagesHostRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'rendering' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [pageCount, setPageCount] = useState<number>(0);
  const [renderedPages, setRenderedPages] = useState<number>(0);
  const pdfBytesRef = useRef<{ url: string; bytes: Uint8Array } | null>(null);

  useEffect(() => {
    if (workerSrc && pdfjsLib.GlobalWorkerOptions.workerSrc !== workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
    }
  }, [workerSrc]);

  useEffect(() => {
    let cancelled = false;
    const abortController = new AbortController();
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
    let activeRenderTask: pdfjsLib.RenderTask | null = null;

    const loadAndRender = async () => {
      setErrorMessage('');
      setRenderedPages(0);

      try {
        let bytes: Uint8Array;
        if (pdfBytesRef.current && pdfBytesRef.current.url === url) {
          bytes = pdfBytesRef.current.bytes;
        } else {
          setStatus('loading');
          const headers: Record<string, string> = {};
          if (authToken) {
            headers.Authorization = `Bearer ${authToken}`;
            headers['X-App-Token'] = authToken;
          }
          const resp = await fetch(url, {
            credentials: 'include',
            headers: Object.keys(headers).length > 0 ? headers : undefined,
            signal: abortController.signal,
          });
          if (!resp.ok) {
            throw new Error(`ไม่สามารถโหลดไฟล์เอกสารได้ (HTTP ${resp.status})`);
          }
          const buffer = await resp.arrayBuffer();
          if (cancelled) return;
          bytes = new Uint8Array(buffer);
          pdfBytesRef.current = { url, bytes };
        }

        if (cancelled) return;
        setStatus('rendering');

        // Copy buffer before transferring to worker so cached bytes remain intact on zoom changes
        const dataCopy = bytes.slice();
        loadingTask = pdfjsLib.getDocument({
          data: dataCopy,
          verbosity: pdfjsLib.VerbosityLevel.ERRORS,
        });
        pdfDoc = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }

        const totalPages = pdfDoc.numPages;
        setPageCount(totalPages);
        onPagesLoaded?.(totalPages);

        const host = pagesHostRef.current;
        if (!host) return;
        host.innerHTML = '';

        const availWidth = Math.max(280, (containerRef.current?.clientWidth || 840) - 48);
        const targetBaseWidth = Math.min(availWidth, 920);
        const outputScale = Math.min(window.devicePixelRatio || 1, 2);

        for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
          if (cancelled) break;
          const page = await pdfDoc.getPage(pageNum);
          if (cancelled) break;

          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = targetBaseWidth / Math.max(baseViewport.width, 1);
          const effectiveScale = Math.max(0.35, fitScale * zoom);
          const viewport = page.getViewport({ scale: effectiveScale });

          const pageWrapper = document.createElement('div');
          pageWrapper.className = 'flex flex-col items-center gap-1.5 w-full';

          const badge = document.createElement('div');
          badge.className = 'text-[11px] font-bold text-slate-600 bg-white/90 px-2.5 py-0.5 rounded-full shadow-sm border border-slate-200';
          badge.textContent = `หน้า ${pageNum} / ${totalPages}`;

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(viewport.width * outputScale));
          canvas.height = Math.max(1, Math.floor(viewport.height * outputScale));
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;
          canvas.className = 'bg-white rounded-xl shadow-lg border border-slate-300 block max-w-none';

          pageWrapper.appendChild(canvas);
          pageWrapper.appendChild(badge);
          host.appendChild(pageWrapper);

          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined;
          activeRenderTask = page.render({
            canvas,
            canvasContext: ctx,
            viewport,
            transform,
          });
          await activeRenderTask.promise;
          activeRenderTask = null;
          if (!cancelled) {
            setRenderedPages(pageNum);
          }
        }

        if (!cancelled) {
          setStatus('ready');
        }
      } catch (err: any) {
        if (cancelled || err?.name === 'AbortError' || err?.name === 'RenderingCancelledException') {
          return;
        }
        setErrorMessage(err instanceof Error ? err.message : 'ไม่สามารถแสดงตัวอย่างไฟล์ PDF ได้');
        setStatus('error');
      }
    };

    void loadAndRender();

    return () => {
      cancelled = true;
      abortController.abort();
      if (activeRenderTask) {
        try {
          activeRenderTask.cancel();
        } catch {
          // ignore
        }
      }
      if (loadingTask) {
        try {
          void loadingTask.destroy();
        } catch {
          // ignore
        }
      }
      if (pdfDoc) {
        try {
          void pdfDoc.cleanup();
        } catch {
          // ignore
        }
      }
    };
  }, [url, zoom, workerSrc]);

  return (
    <div ref={containerRef} className="flex-1 min-h-0 overflow-auto bg-slate-200/90 p-4 sm:p-6 flex flex-col items-center gap-4">
      {(status === 'loading' || status === 'rendering') && (
        <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs sm:text-sm font-bold text-emerald-800 shadow-sm border border-emerald-200 shrink-0">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          <span>
            {status === 'loading'
              ? 'กำลังโหลดไฟล์เอกสาร PDF...'
              : `กำลังสร้างหน้าตัวอย่าง (${renderedPages}/${pageCount || '...'})`}
          </span>
        </div>
      )}

      {status === 'error' ? (
        <div className="my-auto max-w-md w-full rounded-2xl bg-white border border-rose-200 p-6 text-center shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="text-base font-extrabold text-slate-800">ไม่สามารถแสดงตัวอย่าง PDF ในหน้าต่างนี้ได้</div>
          <p className="text-xs sm:text-sm text-slate-600">{errorMessage || 'กรุณากดดาวน์โหลดเอกสารเพื่อเปิดอ่านด้วยโปรแกรม PDF บนอุปกรณ์ของท่าน'}</p>
          <a
            href={downloadUrl}
            download={fileName || 'document.pdf'}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-5 py-2.5 shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            <span>ดาวน์โหลดเอกสาร</span>
          </a>
        </div>
      ) : (
        <div ref={pagesHostRef} className="flex flex-col items-center gap-5 w-full">
          {status === 'loading' && (
            <div className="py-16 flex flex-col items-center gap-2 text-slate-400">
              <FileText className="w-10 h-10 text-slate-300" />
              <span className="text-xs font-semibold">กำลังเตรียมหน้าตัวอย่างเอกสาร...</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
