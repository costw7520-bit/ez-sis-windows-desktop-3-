import React, { useLayoutEffect, useRef, useState } from 'react';
import { FileDown, Printer, X } from 'lucide-react';
import { downloadElementsAsA4Pdf } from '../utils/pdfExport';

interface PrintPreviewModalProps {
  title: string;
  filename: string;
  onClose: () => void;
  children: React.ReactNode;
}

const A4_PX_WIDTH = 794;

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  title,
  filename,
  onClose,
  children,
}) => {
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [previewScale, setPreviewScale] = useState(1);
  const [rawHeight, setRawHeight] = useState(0);

  useLayoutEffect(() => {
    let active = true;

    const measureContainerWidth = () => {
      if (!active) return;
      const rectWidth = scrollAreaRef.current?.getBoundingClientRect().width || window.innerWidth;
      const horizontalPad = rectWidth < 640 ? 20 : 56;
      const rawScale = Math.min(1, Math.max(0.32, (rectWidth - horizontalPad) / A4_PX_WIDTH));
      const nextScale = Math.round(rawScale * 1000) / 1000;
      setPreviewScale((prev) => (Math.abs(prev - nextScale) > 0.002 ? nextScale : prev));
    };

    const measureContentHeight = () => {
      if (!active || !containerRef.current) return;
      const nextHeight = containerRef.current.offsetHeight;
      setRawHeight((prev) => (Math.abs(prev - nextHeight) > 2 ? nextHeight : prev));
    };

    measureContainerWidth();
    measureContentHeight();

    const ro = new ResizeObserver(() => {
      measureContainerWidth();
    });
    if (scrollAreaRef.current) {
      ro.observe(scrollAreaRef.current);
    }

    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        measureContentHeight();
      });
    }

    const handleResize = () => {
      measureContainerWidth();
      measureContentHeight();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      active = false;
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [children]);

  const handleDownloadPdf = async () => {
    if (!containerRef.current) return;
    setExporting(true);
    setExportError(null);
    try {
      const sheets = Array.from(
        containerRef.current.querySelectorAll<HTMLElement>('.a4-sheet')
      );
      await downloadElementsAsA4Pdf(
        sheets.length > 0 ? sheets : [containerRef.current],
        filename
      );
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to generate A4 PDF.');
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const isScaled = previewScale < 0.999;
  const scaledWidth = isScaled ? Math.floor(A4_PX_WIDTH * previewScale) : A4_PX_WIDTH;
  const scaledHeight = isScaled && rawHeight > 0 ? Math.ceil(rawHeight * previewScale) : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="no-print fixed inset-0 z-50 bg-[#000000]/80 flex flex-col overflow-hidden"
    >
      {/* Top Action Bar */}
      <div className="bg-[#060E22] text-[#FFFFFF] px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b-2 border-[#000000] shrink-0">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm sm:text-lg font-black truncate">{title}</h2>
          <p className="text-[11px] sm:text-xs font-bold text-[#E5E7EB] truncate">
            {exportError ? exportError : 'A4 Portrait Preview (210mm × 297mm)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[40px] sm:min-h-[42px] bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E7EB] rounded-lg text-xs sm:text-sm font-black cursor-pointer disabled:opacity-60"
          >
            <FileDown className="w-4 h-4 shrink-0" />
            <span>{exporting ? 'Generating...' : 'Download A4 PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[40px] sm:min-h-[42px] bg-[#030712] text-[#FFFFFF] border-2 border-[#FFFFFF] hover:bg-[#4B5563] rounded-lg text-xs sm:text-sm font-black cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close print preview"
            className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center bg-[#FFFFFF] text-[#000000] rounded-lg hover:bg-[#E5E7EB] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Scrollable A4 Preview Canvas (stabilized & auto-scaled for phone/tablet windows) */}
      <div
        ref={scrollAreaRef}
        style={{ scrollbarGutter: 'stable' }}
        className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y bg-[#4B5563] px-2 py-3 sm:p-6"
      >
        <div
          style={{
            width: `${scaledWidth}px`,
            height: scaledHeight ? `${scaledHeight}px` : undefined,
          }}
          className="relative mx-auto overflow-hidden"
        >
          <div
            ref={containerRef}
            style={
              isScaled
                ? {
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: `${A4_PX_WIDTH}px`,
                    transform: `scale(${previewScale})`,
                    transformOrigin: 'top left',
                  }
                : {
                    width: `${A4_PX_WIDTH}px`,
                  }
            }
            className="space-y-6"
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
