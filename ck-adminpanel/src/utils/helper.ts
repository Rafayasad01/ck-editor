/* src/utils/helper.ts */

// ---------- Generic helpers ----------
export const getInitials = (name: string) => {
  if (!name) return '';
  const parts = name.trim().split(/\s+/);
  const a = parts[0]?.[0]?.toUpperCase() ?? '';
  const b = parts[1]?.[0]?.toUpperCase() ?? '';
  return `${a}${b}`;
};

export function breakCamelCase(text: string): string {
  return text
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (s) => s.toUpperCase());
}

export function handleErrorMessage(error: any): string {
  const detail = error?.response?.data?.detail;
  if (!detail) return 'Something went wrong.';
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail))
    return detail.map((i) => i?.msg || JSON.stringify(i)).join('; ');
  return JSON.stringify(detail);
}

export function textWordCount(html: string) {
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text ? text.split(' ').length : 0;
}

// ---------- Upload helpers (uses your service) ----------
import service from '@/services/adminapp/series-chapters';

/** Upload a single image; returns a stable public URL. */
export async function uploadImageToServer(
  file: File,
  chapterId?: string
): Promise<string> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await service.uploadImage(fd, chapterId);
  if (!res?.data?.success) throw new Error('Image upload failed');
  return res.data.data.url as string;
}

/** Upload original doc (pdf/docx/txt...) for archive; returns stored URL. */
export async function uploadDocToServer(file: File, chapterId: string) {
  const fd = new FormData();
  fd.append('file', file);
  const res = await service.uploadDoc(fd, chapterId);
  if (!res?.data?.success) throw new Error('Doc upload failed');
  return res.data.data.url as string;
}

// ---------- DataURL ↔ File ----------
export async function dataURLtoFile(
  dataUrl: string,
  filename: string
): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || 'image/png' });
}

/**
 * Replace <img src="data:..."> with uploaded URLs via provided uploader.
 */
export async function replaceDataImagesWithUploaded(
  html: string,
  uploader: (file: File) => Promise<string>
): Promise<string> {
  const div = document.createElement('div');
  div.innerHTML = html;

  const imgs = Array.from(div.querySelectorAll('img')) as HTMLImageElement[];
  for (const img of imgs) {
    const src = img.getAttribute('src') || '';
    if (src.startsWith('data:')) {
      const file = await dataURLtoFile(src, `doc-image-${Date.now()}.png`);
      const url = await uploader(file);
      img.setAttribute('src', url);
    }
  }
  return div.innerHTML;
}

// ---------- PDF & DOCX imports ----------
// PDF.js — run WITHOUT a worker to avoid bundler issues
import { getDocument } from 'pdfjs-dist';

// DOCX (mammoth) – add a small shim d.ts (below) for types
import * as mammoth from 'mammoth/mammoth.browser';

// ---------- Types for editor interactions ----------
import type React from 'react';

export type EditorMap = Record<number, any>;
export type Page = { id: number; content: string };

export type EditorDeps = {
  PAGE_HEIGHT: number;
  editorRefs: React.MutableRefObject<EditorMap>;
  pagesRef: React.MutableRefObject<Map<number, string>>;
  getPages: () => Page[];
  setPages: React.Dispatch<React.SetStateAction<Page[]>>;
  getActiveEditorId: () => number | null;
  setActiveEditorId: (id: number) => void;
  createPage: (content?: string) => Page;
};

/**
 * Insert HTML in small chunks; auto-add pages if current overflows PAGE_HEIGHT.
 */
export async function insertHtmlAcrossPages(html: string, deps: EditorDeps) {
  const {
    PAGE_HEIGHT,
    editorRefs,
    pagesRef,
    getPages,
    setPages,
    getActiveEditorId,
    setActiveEditorId,
    createPage,
  } = deps;

  const chunks = html
    .replace(/<\/(p|h1|h2|h3|ul|ol|li|div)>/gi, '</$1>\n')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const pickFirstEditorId = () => getPages()[0]?.id ?? null;

  let currentId = getActiveEditorId() ?? pickFirstEditorId();
  if (currentId == null) return;

  let ed = editorRefs.current[currentId];
  if (!ed) {
    await new Promise((r) => setTimeout(r, 0));
    ed = editorRefs.current[currentId];
  }
  if (!ed) return;

  for (const chunk of chunks) {
    ed.chain().focus().insertContent(chunk).run();

    const contentEl = document.getElementById(`content-${currentId}`);
    const height = contentEl?.getBoundingClientRect().height || 0;

    if (height > PAGE_HEIGHT - 40) {
      ed.chain().undo().run(); // revert on current page

      const np = createPage('');
      setPages((prev) => [...prev, np]);
      pagesRef.current.set(np.id, '');

      await new Promise((r) => setTimeout(r, 0));
      currentId = np.id;
      setActiveEditorId(currentId);

      ed = editorRefs.current[currentId];
      ed?.chain().focus().insertContent(chunk).run();
    }
  }
}

/**
 * PDF -> per-page PNG images -> upload -> insert per editor page as resizableImage.
 * (No worker: pass `disableWorker: true` to pdf.js)
 */
export async function importPdfAsPageImages(
  file: File,
  deps: EditorDeps,
  uploader: (file: File) => Promise<string>
) {
  const { editorRefs, setPages, pagesRef, createPage } = deps;

  const buffer = await file.arrayBuffer();
  const pdf = await getDocument({ data: buffer, disableWorker: true }).promise;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    // pdf.js types require "canvas" in params
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const dataUrl = canvas.toDataURL('image/png');
    const imageFile = await dataURLtoFile(dataUrl, `pdf-page-${pageNum}.png`);
    const url = await uploader(imageFile);

    const np = createPage('');
    setPages((prev) => [...prev, np]);
    pagesRef.current.set(np.id, '');
    await new Promise((r) => setTimeout(r, 0));
    const ed = editorRefs.current[np.id];
    ed?.chain()
      .focus()
      .insertContent({
        type: 'resizableImage',
        attrs: { src: url, width: '650px', height: 'auto' },
      })
      .run();
  }
}

/**
 * DOCX -> HTML via mammoth -> upload embedded images -> insert across pages as editable HTML.
 */
export async function importDocxAsEditableHtml(
  file: File,
  deps: EditorDeps,
  uploader: (file: File) => Promise<string>
) {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml(
    { arrayBuffer },
    {
      styleMap: [
        'p[style-name="Title"] => h1:fresh',
        'p[style-name="Subtitle"] => h2:fresh',
      ],
      convertImage: mammoth.images.inline(async (element: any) => {
        const base64 = await element.read('base64');
        return { src: `data:${element.contentType};base64,${base64}` };
      }),
    }
  );

  const htmlWithUrls = await replaceDataImagesWithUploaded(
    result.value,
    uploader
  );
  await insertHtmlAcrossPages(htmlWithUrls, deps);
}

/**
 * Editor DOM handlers (paste/drop) that do async image upload but return boolean synchronously.
 * Use inside tiptap Editor as `editorProps`.
 */
export function buildEditorProps(
  pageId: number,
  deps: { PAGE_HEIGHT: number; editorRefs: React.MutableRefObject<EditorMap> },
  uploader: (file: File) => Promise<string>
) {
  const { PAGE_HEIGHT, editorRefs } = deps;

  return {
    handlePaste(_view: any, event: ClipboardEvent) {
      const el = document.getElementById(`content-${pageId}`);
      if (el && el.scrollHeight > PAGE_HEIGHT) {
        alert('⚠️ Cannot paste. Page is full. Add a new page.');
        event.preventDefault();
        return true;
      }

      const items = event.clipboardData?.items;
      if (!items?.length) return false;

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && file.type.startsWith('image/')) {
            event.preventDefault();
            (async () => {
              try {
                const url = await uploader(file);
                const ed = editorRefs.current[pageId];
                ed?.chain()
                  .focus()
                  .insertContent({
                    type: 'resizableImage',
                    attrs: { src: url, width: '300px', height: 'auto' },
                  })
                  .run();
              } catch (err) {
                console.error('Paste upload error', err);
                alert('Failed to upload pasted image.');
              }
            })();
            return true;
          }
        }
      }
      return false;
    },

    handleDrop(_view: any, event: DragEvent) {
      const el = document.getElementById(`content-${pageId}`);
      if (el && el.scrollHeight > PAGE_HEIGHT) {
        alert('⚠️ Cannot drop. Page is full. Add a new page.');
        event.preventDefault();
        return true;
      }

      const dt = event.dataTransfer;
      if (!dt?.files?.length) return false;

      const images = Array.from(dt.files).filter((f) =>
        f.type.startsWith('image/')
      );
      if (images.length === 0) return false;

      event.preventDefault();
      (async () => {
        try {
          for (const file of images) {
            const url = await uploader(file);
            const ed = editorRefs.current[pageId];
            ed?.chain()
              .focus()
              .insertContent({
                type: 'resizableImage',
                attrs: { src: url, width: '300px', height: 'auto' },
              })
              .run();
          }
        } catch (err) {
          console.error('Drop upload error', err);
          alert('Failed to upload dropped image(s).');
        }
      })();

      return true;
    },
  } as any;
}
