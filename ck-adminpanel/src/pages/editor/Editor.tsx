// pages/AddFormThree.tsx
import './Editor.css';
import { useState, useEffect, useRef, useMemo } from 'react';
import { Editor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Image from '@tiptap/extension-image';
import { ResizableImage } from '@/utils/resizableImage';
import debounce from 'lodash/debounce';
import service from '@/services/adminapp/series-chapters';
import { useLocation } from 'react-router';

import {
  getInitials,
  breakCamelCase,
  handleErrorMessage,
  textWordCount,
  uploadImageToServer,
  uploadDocToServer,
  buildEditorProps,
  insertHtmlAcrossPages,
  importPdfAsPageImages,
  importDocxAsEditableHtml,
  type EditorDeps,
} from '@/utils/helper';

import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Image as ImageIcon,
  Strikethrough,
  Undo2,
  Redo2,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Pilcrow,
  X,
  Plus,
  Loader2,
  AlertTriangle,
} from 'lucide-react';

const PAGE_HEIGHT = 1123; // A4 height in px @ 96 DPI
const PAGE_WIDTH = 794;

const createPage = (content = '') => ({
  id: Date.now() + Math.random(),
  content,
});

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'conflict';

const AddFormThree = () => {
  const { state } = useLocation();

  // ---- Refs/state not causing re-renders on keystrokes
  const pagesRef = useRef<Map<number, string>>(new Map());
  const hasFocusedRef = useRef(false);
  const [hydratedIds, setHydratedIds] = useState<Set<number>>(new Set());

  // ---- Right rail
  const [seriesList, setSeriesList] = useState<any[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [selectedSeriesId, setSelectedSeriesId] = useState<string | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(
    null
  );

  // ---- Editors & frames
  const [pages, setPages] = useState(() => [createPage('')]);
  const [activeEditorId, setActiveEditorId] = useState<number | null>(null);
  const editorRefs = useRef<Record<number, Editor | undefined>>({});

  // ---- Save status
  const [uiSaveStatus, setUiSaveStatus] = useState<SaveStatus>('idle');
  const saveStatusRef = useRef<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  const setSaveStatus = (s: SaveStatus) => {
    saveStatusRef.current = s;
    queueMicrotask(() => setUiSaveStatus(saveStatusRef.current));
  };

  // ---- Upload inputs
  const imageInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  // ---------- Helpers ----------
  const getAllPagesHtml = () =>
    pages.map((p) => {
      const live = editorRefs.current[p.id]?.getHTML();
      const fromRef = pagesRef.current.get(p.id);
      return { id: p.id, html: live ?? fromRef ?? p.content ?? '' };
    });

  const collectPayload = () => {
    const pagesData = getAllPagesHtml();
    const allHtml = pagesData.map((p) => p.html).join('\n');
    return {
      pagesData,
      word_count: textWordCount(allHtml),
      page_count: pagesData.length,
    };
  };

  // ---------- Series tree ----------
  const loadSeriesTree = async () => {
    try {
      const res = await service.seriesTree({ dept: state?.department });
      const list = res?.data?.data?.list || [];
      setSeriesList(list);

      if (list.length && !selectedSeriesId) {
        setExpanded((e) => ({ ...e, [list[0].id]: true }));
        setSelectedSeriesId(list[0].id);
        if (list[0].chapters?.length)
          setSelectedChapterId(list[0].chapters[0].id);
      }
    } catch {}
  };

  useEffect(() => {
    loadSeriesTree();
  }, []);

  // ---------- Add Chapter ----------
  const onAddChapter = async (seriesId: string) => {
    const name = window.prompt('Enter chapter name');
    if (!name || !name.trim()) return;

    try {
      const res = await service.insertChapterBySeriesId(seriesId, {
        title: name.trim(),
      });
      const chapter = res?.data?.data;
      if (!chapter) return;

      setSeriesList((list) =>
        list.map((s: any) =>
          s.id === seriesId
            ? {
                ...s,
                chapter_count: (s.chapter_count || 0) + 1,
                chapters: [...(s.chapters || []), chapter],
              }
            : s
        )
      );

      setExpanded((e) => ({ ...e, [seriesId]: true }));
      setSelectedSeriesId(seriesId);

      await manualSave(); // flush current

      setSelectedChapterId(chapter.id);
      const fresh = [createPage('')];
      setPages(fresh);
      pagesRef.current = new Map([[fresh[0].id, '']]);
      editorRefs.current = {};
      setSaveStatus('idle');
      setLastSavedAt(null);
    } catch {}
  };

  // ---------- Load chapter content ----------
  useEffect(() => {
    const load = async () => {
      if (!selectedChapterId) return;

      try {
        const res = await service.contentByChapterId(selectedChapterId, {});
        const data = res?.data?.data || {};

        const ej = data.editor_json ?? data.editorJson ?? {};
        const updatedAt = data.updated_at ?? data.updatedAt;

        // destroy old editors first
        Object.values(editorRefs.current).forEach((ed) => ed?.destroy?.());
        editorRefs.current = {};
        setHydratedIds(new Set());
        hasFocusedRef.current = false;

        let rawPages: any[] = [];
        if (Array.isArray(ej.pages)) rawPages = ej.pages;
        else if (Array.isArray(ej)) rawPages = ej;

        const restored =
          rawPages.length > 0
            ? rawPages.map((p: any) =>
                typeof p === 'string'
                  ? { id: Date.now() + Math.random(), content: p }
                  : {
                      id:
                        typeof p.id === 'number'
                          ? p.id
                          : Date.now() + Math.random(),
                      content: String(p.html ?? ''),
                    }
              )
            : [createPage('')];

        setPages(restored);
        pagesRef.current = new Map(restored.map((p) => [p.id, p.content]));

        setSaveStatus('idle');
        setLastSavedAt(updatedAt ? new Date(updatedAt) : new Date());
      } catch {
        Object.values(editorRefs.current).forEach((ed) => ed?.destroy?.());
        editorRefs.current = {};
        setHydratedIds(new Set());
        hasFocusedRef.current = false;

        const fresh = [createPage('')];
        setPages(fresh);
        pagesRef.current = new Map([[fresh[0].id, '']]);
        setSaveStatus('idle');
        setLastSavedAt(null);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedChapterId]);

  const openChapter = async (sId: string, chId: string) => {
    if (chId === selectedChapterId) return;
    scheduleSave.flush?.();
    await manualSave();
    setSelectedSeriesId(sId);
    setSelectedChapterId(chId);
  };

  // ---------- Save ----------
  const manualSave = async () => {
    if (!selectedChapterId) return;
    scheduleSave.flush?.();

    const { pagesData, word_count, page_count } = collectPayload();

    const payload = {
      editor_json: { pages: pagesData },
      word_count,
      page_count,
      client_updated_at: lastSavedAt ? lastSavedAt.toISOString() : undefined,
    };

    try {
      setSaveStatus('saving');
      const res = await service.updateContentByChapterId(
        selectedChapterId,
        payload
      );
      const updatedAt =
        res?.data?.data?.updated_at ?? res?.data?.data?.updatedAt;
      setLastSavedAt(updatedAt ? new Date(updatedAt) : new Date());
      setSaveStatus('saved');
    } catch (err: any) {
      if (err?.response?.status === 409) setSaveStatus('conflict');
      else setSaveStatus('error');
    }
  };

  const scheduleSave = useMemo(
    () =>
      debounce(async () => {
        if (!selectedChapterId) return;
        setSaveStatus('saving');

        const { pagesData, word_count, page_count } = collectPayload();
        const payload = {
          editor_json: { pages: pagesData },
          word_count,
          page_count,
          client_updated_at: lastSavedAt
            ? lastSavedAt.toISOString()
            : undefined,
        };

        try {
          const res = await service.updateContentByChapterId(
            selectedChapterId,
            payload
          );
          const updatedAt =
            res?.data?.data?.updated_at ?? res?.data?.data?.updatedAt;
          setLastSavedAt(updatedAt ? new Date(updatedAt) : new Date());
          setSaveStatus('saved');
        } catch (err: any) {
          if (err?.response?.status === 409) setSaveStatus('conflict');
          else setSaveStatus('error');
        }
      }, 1000),
    [selectedChapterId, pages.length]
  );

  // ---------- Page ops ----------
  const addPage = () => {
    const newPage = createPage('');
    setPages((prev) => [...prev, newPage]);
    pagesRef.current.set(newPage.id, '');
  };

  const removePage = (id: number) => {
    if (pages.length === 1) return;
    setPages((prev) => prev.filter((p) => p.id !== id));
    pagesRef.current.delete(id);
    delete editorRefs.current[id];
    setHydratedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const allEditorsReady = useMemo(
    () => pages.every((p) => !!editorRefs.current[p.id]),
    [pages, hydratedIds]
  );

  // ---------- Create Editor instances ----------
  useEffect(() => {
    pages.forEach((page) => {
      if (editorRefs.current[page.id]) return;

      if (!pagesRef.current.has(page.id)) {
        pagesRef.current.set(page.id, page.content || '');
      }

      const editor = new Editor({
        content: pagesRef.current.get(page.id) ?? page.content,
        extensions: [
          StarterKit,
          Underline,
          TextAlign.configure({ types: ['heading', 'paragraph'] }),
          Image,
          ResizableImage,
        ],
        editorProps: buildEditorProps(
          page.id,
          { PAGE_HEIGHT, editorRefs },
          (file: any) =>
            uploadImageToServer(file, selectedChapterId ?? undefined)
        ),
        onUpdate: ({ editor }) => {
          const html = editor.getHTML();

          const contentEl = document.getElementById(`content-${page.id}`);
          const height = contentEl?.getBoundingClientRect().height || 0;
          const percent = Math.min((height / PAGE_HEIGHT) * 100, 100).toFixed(
            0
          );
          const percentText = document.getElementById(`percent-${page.id}`);
          const bar = document.getElementById(`bar-${page.id}`);
          if (percentText) percentText.textContent = `${percent}%`;
          if (bar) (bar as HTMLElement).style.width = `${percent}%`;

          if (height > PAGE_HEIGHT) {
            alert('⚠️ Page is full. Add a new page.');
            return;
          }

          pagesRef.current.set(page.id, html);
          scheduleSave();
        },
        onFocus: () => setActiveEditorId(page.id),
      });

      // seed ref immediately
      pagesRef.current.set(page.id, editor.getHTML());

      editorRefs.current[page.id] = editor;
      setHydratedIds((prev) => {
        const next = new Set(prev);
        next.add(page.id);
        return next;
      });

      if (!hasFocusedRef.current) {
        queueMicrotask(() => editor.commands.focus('end'));
        hasFocusedRef.current = true;
        setActiveEditorId(page.id);
      }
    });

    return () => {
      // per-page destroy handled elsewhere
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages, selectedChapterId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      try {
        scheduleSave.flush?.();
      } catch {}
      Object.values(editorRefs.current).forEach((ed) => ed?.destroy?.());
      editorRefs.current = {};
    };
  }, [scheduleSave]);

  // ---------- UI handlers ----------
  const activeEditor: Editor | null =
    activeEditorId != null
      ? (editorRefs.current[activeEditorId] ?? null)
      : null;

  const onClickUploadImage = () => imageInputRef.current?.click();
  const onClickUploadDoc = () => docInputRef.current?.click();

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.currentTarget.value = '';
    if (!file || !activeEditor) return;

    try {
      const url = await uploadImageToServer(
        file,
        selectedChapterId ?? undefined
      );
      activeEditor
        .chain()
        .focus()
        .insertContent({
          type: 'resizableImage',
          attrs: { src: url, width: '300px', height: 'auto' },
        })
        .run();
    } catch (err) {
      console.error('Image upload error', err);
      alert('Failed to upload image.');
    }
  };

  const handleDocUploadChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.currentTarget.value = '';
    if (!file || !selectedChapterId) return;

    try {
      // store original doc in /uploads/docs/... (backend handles foldering)
      await uploadDocToServer(file, selectedChapterId);

      const deps: EditorDeps = {
        PAGE_HEIGHT,
        editorRefs,
        pagesRef,
        getPages: () => pages,
        setPages,
        getActiveEditorId: () => activeEditorId,
        setActiveEditorId: (id: number) => setActiveEditorId(id),
        createPage,
      };

      const uploader = (f: File) => uploadImageToServer(f, selectedChapterId);

      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        await importPdfAsPageImages(file, deps, uploader); // exact layout as images
      } else if (
        file.type ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        /\.docx$/i.test(file.name)
      ) {
        await importDocxAsEditableHtml(file, deps, uploader); // editable HTML + images
      } else if (file.type.startsWith('text/') || /\.txt$/i.test(file.name)) {
        const txt = await file.text();
        const safe = txt.replace(
          /[&<>]/g,
          (c) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }) as any)[c] || c
        );
        await insertHtmlAcrossPages(`<pre>${safe}</pre>`, deps);
      } else {
        alert(
          'Document saved, but automatic import is implemented for PDF, DOCX, and TXT only.'
        );
      }

      await manualSave();
    } catch (err) {
      console.error(err);
      alert('Failed to upload/import document.');
    }
  };

  // ---------- Render ----------
  return (
    <div className="editor-container">
      {/* Left thumbnails */}
      <div className="page-thumbnails">
        {pages.map((page, index) => {
          const live = editorRefs.current[page.id]?.getHTML();
          const fromRef = pagesRef.current.get(page.id);
          const htmlForThumb = live ?? fromRef ?? page.content ?? '';

          return (
            <div
              key={page.id}
              className="thumbnail"
              onClick={() => {
                const el = document.getElementById(`page-${page.id}`);
                el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              <div className="thumbnail-number">P-{index + 1}</div>
              <div
                className="thumbnail-box"
                dangerouslySetInnerHTML={{
                  __html: htmlForThumb.replace(
                    /<div class="resizable-image"([^>]*)><\/div>/g,
                    (_: any, attrs: any) => {
                      const srcMatch = attrs.match(/src="([^"]+)"/);
                      const widthMatch = attrs.match(/width="([^"]+)"/);
                      const heightMatch = attrs.match(/height="([^"]+)"/);
                      const src = srcMatch?.[1] ?? '';
                      const width = widthMatch?.[1] ?? '100px';
                      const height = heightMatch?.[1] ?? 'auto';
                      return `<img src="${src}" style="width:${width};height:${height};object-fit:contain;" />`;
                    }
                  ),
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Main editor */}
      <div className="editor-wrapper">
        {/* Toolbar */}
        <div className="fixed top-0 left-0 w-full z-50 bg-white shadow flex items-center justify-center gap-2 px-4 py-2">
          <ToolbarButton
            onClick={() => activeEditor?.chain().focus().toggleBold().run()}
            icon={Bold}
            isActive={activeEditor?.isActive('bold')}
            title="Bold"
          />
          <ToolbarButton
            onClick={() => activeEditor?.chain().focus().toggleItalic().run()}
            icon={Italic}
            isActive={activeEditor?.isActive('italic')}
            title="Italic"
          />
          <ToolbarButton
            onClick={() =>
              activeEditor?.chain().focus().toggleUnderline().run()
            }
            icon={UnderlineIcon}
            isActive={activeEditor?.isActive('underline')}
            title="Underline"
          />
          <ToolbarButton
            onClick={() => activeEditor?.chain().focus().toggleStrike().run()}
            icon={Strikethrough}
            isActive={activeEditor?.isActive('strike')}
            title="Strikethrough"
          />
          <ToolbarButton
            onClick={() => activeEditor?.chain().focus().setParagraph().run()}
            icon={Pilcrow}
            isActive={activeEditor?.isActive('paragraph')}
            title="Paragraph"
          />
          <ToolbarButton
            onClick={() =>
              activeEditor?.chain().focus().toggleHeading({ level: 1 }).run()
            }
            icon={Heading1}
            isActive={activeEditor?.isActive('heading', { level: 1 })}
            title="Heading 1"
          />
          <ToolbarButton
            onClick={() =>
              activeEditor?.chain().focus().toggleHeading({ level: 2 }).run()
            }
            icon={Heading2}
            isActive={activeEditor?.isActive('heading', { level: 2 })}
            title="Heading 2"
          />

          {/* Upload image */}
          <ToolbarButton
            onClick={onClickUploadImage}
            icon={ImageIcon}
            title="Upload Image"
          />
          <input
            type="file"
            accept="image/*"
            ref={imageInputRef}
            onChange={handleImageUpload}
            style={{ display: 'none' }}
          />

          {/* Lists & Align */}
          <ToolbarButton
            onClick={() =>
              activeEditor?.chain().focus().toggleBulletList().run()
            }
            icon={List}
            isActive={activeEditor?.isActive('bulletList')}
            title="Bullet List"
          />
          <ToolbarButton
            onClick={() =>
              activeEditor?.chain().focus().toggleOrderedList().run()
            }
            icon={ListOrdered}
            isActive={activeEditor?.isActive('orderedList')}
            title="Numbered List"
          />
          <ToolbarButton
            onClick={() =>
              activeEditor?.chain().focus().setTextAlign('left').run()
            }
            icon={AlignLeft}
            title="Align Left"
          />
          <ToolbarButton
            onClick={() =>
              activeEditor?.chain().focus().setTextAlign('center').run()
            }
            icon={AlignCenter}
            title="Align Center"
          />
          <ToolbarButton
            onClick={() =>
              activeEditor?.chain().focus().setTextAlign('right').run()
            }
            icon={AlignRight}
            title="Align Right"
          />
          <ToolbarButton
            onClick={() => activeEditor?.chain().focus().undo().run()}
            icon={Undo2}
            title="Undo"
          />
          <ToolbarButton
            onClick={() => activeEditor?.chain().focus().redo().run()}
            icon={Redo2}
            title="Redo"
          />

          {/* Right-side actions */}
          <div className="mx-4 flex items-center gap-2">
            <button className="add-page-button" onClick={addPage}>
              New Page
            </button>

            {/* Upload Document */}
            <button className="add-page-button" onClick={onClickUploadDoc}>
              Upload Document
            </button>
            <input
              type="file"
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              ref={docInputRef}
              onChange={handleDocUploadChange}
              style={{ display: 'none' }}
            />

            <button
              className="ml-2 add-page-button"
              onClick={manualSave}
              disabled={!selectedChapterId || !allEditorsReady}
            >
              Save
            </button>
            <div className="text-xs px-2 py-1 rounded bg-gray-100 flex items-center gap-1">
              {uiSaveStatus === 'saving' && (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" /> Saving…
                </>
              )}
              {uiSaveStatus === 'saved' && <>Saved</>}
              {uiSaveStatus === 'error' && (
                <>
                  <AlertTriangle className="h-3 w-3 text-red-500" /> Error
                </>
              )}
              {uiSaveStatus === 'conflict' && (
                <>
                  <AlertTriangle className="h-3 w-3 text-amber-500" /> Out of
                  date
                </>
              )}
              {uiSaveStatus === 'idle' && <>Idle</>}
            </div>
          </div>
        </div>

        {pages.map((page, index) => (
          <div
            key={page.id}
            id={`page-${page.id}`}
            className="editor-page"
            style={{ width: PAGE_WIDTH, minHeight: PAGE_HEIGHT }}
          >
            {index !== 0 && (
              <div
                className="page-delete-button"
                onClick={() => removePage(page.id)}
              >
                <X size={22} />
              </div>
            )}

            <div id={`meter-${page.id}`} className="page-meter">
              Page usage: <span id={`percent-${page.id}`}>0%</span>
              <div className="meter-bar">
                <div id={`bar-${page.id}`} className="meter-fill" />
              </div>
            </div>

            <div id={`content-${page.id}`} className="editor-inner-content">
              {hydratedIds.has(page.id) && editorRefs.current[page.id] ? (
                <EditorContent editor={editorRefs.current[page.id]!} />
              ) : (
                <div className="h-[1.5rem]" />
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Right Series & Chapters Accordion */}
      <div className="w-[300px] p-4 mt-[15px] bg-white border-l fixed right-0 top-10 h-screen overflow-y-scroll border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-bold">📚 Series & Chapters</h2>
        </div>

        <div className="space-y-3">
          {seriesList.map((s: any) => {
            const isOpen = !!expanded[s.id];
            return (
              <div key={s.id} className="border rounded shadow-sm">
                <button
                  className="w-full px-4 py-3 text-left font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 focus:outline-none flex items-center justify-between gap-2"
                  type="button"
                  onClick={() =>
                    setExpanded((e) => ({ ...e, [s.id]: !isOpen }))
                  }
                >
                  <span className="truncate">{s.title}</span>
                  <span className="text-xs text-gray-500">
                    {s.chapter_count}
                  </span>
                  <span className="text-gray-400">{isOpen ? '▲' : '▼'}</span>
                </button>

                {isOpen && (
                  <div className="bg-white">
                    <ul className="pl-6 pr-4 py-2 text-sm text-gray-800">
                      {(s.chapters || []).map((ch: any) => {
                        const active = selectedChapterId === ch.id;
                        return (
                          <li
                            key={ch.id}
                            className={`py-1 cursor-pointer hover:text-blue-600 flex items-center justify-between ${
                              active ? 'text-blue-600 font-semibold' : ''
                            }`}
                            onClick={() => openChapter(s.id, ch.id)}
                          >
                            <span className="truncate">{ch.title}</span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded ${
                                ch.status === 'published'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {ch.status}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    <button
                      className="m-3 inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700"
                      onClick={() => onAddChapter(s.id)}
                    >
                      <Plus className="h-4 w-4" /> Add chapter
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

function ToolbarButton({
  onClick,
  icon: Icon,
  isActive,
  title,
}: {
  onClick: () => void;
  icon: any;
  isActive?: boolean;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`p-2 rounded hover:bg-gray-200 ${isActive ? 'bg-gray-300' : ''}`}
    >
      <Icon size={18} />
    </button>
  );
}

export default AddFormThree;
