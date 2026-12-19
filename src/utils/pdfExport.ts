import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

let cachedFontEmbedCss: string | null = null;
let fontCssPromise: Promise<string> | null = null;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read font blob'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

async function inlineCssFontUrls(cssText: string, baseUrl: string): Promise<string> {
  const matches = Array.from(cssText.matchAll(/url\((['"]?)([^'")]+)\1\)/g));
  if (matches.length === 0) return cssText;

  let resolved = cssText;
  const replacements = new Map<string, string>();

  await Promise.all(
    matches.map(async (match) => {
      const fullMatch = match[0];
      const rawUrl = match[2];
      if (!rawUrl || rawUrl.startsWith('data:') || replacements.has(fullMatch)) return;

      try {
        const absoluteUrl = new URL(rawUrl, baseUrl).href;
        const res = await fetch(absoluteUrl, { mode: 'cors' });
        if (!res.ok) return;
        const blob = await res.blob();
        const dataUrl = await blobToDataUrl(blob);
        replacements.set(fullMatch, `url("${dataUrl}")`);
      } catch {
        // Ignore offline/CORS font fetch failures silently
      }
    })
  );

  for (const [original, replacement] of replacements.entries()) {
    resolved = resolved.split(original).join(replacement);
  }
  return resolved;
}

/**
 * Safely gathers @font-face CSS without calling html-to-image's internal getCSSRules(),
 * which throws SecurityError console errors when any CSSStyleSheet has restricted cssRules.
 * Always returns a string (possibly '') so html-to-image bypasses getWebFontCSS().
 */
async function getSafeFontEmbedCss(): Promise<string> {
  if (cachedFontEmbedCss !== null) return cachedFontEmbedCss;
  if (fontCssPromise) return fontCssPromise;

  fontCssPromise = (async () => {
    const cssChunks: string[] = [];
    const seenUrls = new Set<string>();

    // 1. Collect accessible @font-face rules from local stylesheets silently
    try {
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          const rules = sheet.cssRules;
          if (!rules) continue;
          const baseHref = sheet.href || window.location.href;
          for (const rule of Array.from(rules)) {
            if (rule.type === CSSRule.FONT_FACE_RULE) {
              cssChunks.push(await inlineCssFontUrls(rule.cssText, baseHref));
            }
          }
          if (sheet.href) seenUrls.add(sheet.href);
        } catch {
          // Cross-origin or browser-injected stylesheet; fetch below if it's a <link>
        }
      }
    } catch {
      // Ignore document.styleSheets inspection failure
    }

    // 2. Safely fetch external Google Fonts stylesheets if not already read from cssRules
    try {
      const links = Array.from(
        document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')
      );
      await Promise.all(
        links.map(async (link) => {
          const href = link.href;
          if (!href || seenUrls.has(href)) return;
          if (!href.includes('fonts.googleapis.com') && !href.startsWith(window.location.origin)) {
            return;
          }
          seenUrls.add(href);
          try {
            const res = await fetch(href, { mode: 'cors' });
            if (!res.ok) return;
            const text = await res.text();
            cssChunks.push(await inlineCssFontUrls(text, href));
          } catch {
            // Offline or blocked font CSS: fall back to system/cached fonts silently
          }
        })
      );
    } catch {
      // Ignore link enumeration errors
    }

    const joined = cssChunks.filter(Boolean).join('\n');
    cachedFontEmbedCss = joined;
    return joined;
  })();

  return fontCssPromise;
}

async function waitForImagesAndFonts(element: HTMLElement): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness errors
    }
  }

  const images = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        })
    )
  );
}

/**
 * Exports one or more rendered A4 sheet DOM elements as a multi-page A4 Portrait PDF.
 * Uses html-to-image with pre-resolved fontEmbedCSS so Ge'ez/Amharic fonts render cleanly
 * without triggering SecurityError on cross-origin stylesheet.cssRules.
 */
export async function downloadElementsAsA4Pdf(
  elements: HTMLElement[],
  filename: string
): Promise<void> {
  if (elements.length === 0) return;

  const fontEmbedCSS = await getSafeFontEmbedCss();

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    await waitForImagesAndFonts(el);

    let dataUrl: string;
    try {
      dataUrl = await toPng(el, {
        quality: 1.0,
        pixelRatio: 2,
        backgroundColor: '#FFFFFF',
        cacheBust: true,
        fontEmbedCSS,
      });
    } catch {
      // Retry without font embedding if any embedded font data caused an issue
      dataUrl = await toPng(el, {
        quality: 1.0,
        pixelRatio: 2,
        backgroundColor: '#FFFFFF',
        cacheBust: true,
        skipFonts: true,
        fontEmbedCSS: '',
      });
    }

    if (i > 0) {
      pdf.addPage('a4', 'portrait');
    }

    const imgProps = pdf.getImageProperties(dataUrl);
    const ratio = Math.min(pageWidth / imgProps.width, pageHeight / imgProps.height);
    const renderW = imgProps.width * ratio;
    const renderH = imgProps.height * ratio;
    const offsetX = (pageWidth - renderW) / 2;
    const offsetY = 0;

    pdf.addImage(dataUrl, 'PNG', offsetX, offsetY, renderW, renderH, undefined, 'FAST');
  }

  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
