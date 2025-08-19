import { useState, useEffect, useRef } from 'react';
import { useEditor, EditorContent, Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import Image from '@tiptap/extension-image';
import { ResizableImage } from '@/utils/resizableImage';
import debounce from 'lodash/debounce';
import './Editor.css';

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
} from 'lucide-react';

const PAGE_HEIGHT = 1123; // A4 height in px at 96 DPI
const PAGE_WIDTH = 794; // A4 width in px at 96 DPI

const createPage = (content = '') => ({
  id: Date.now() + Math.random(),
  content,
});

const AddFormThree = () => {
  const [pages, setPages] = useState(() => [createPage()]);
  const [activeEditorId, setActiveEditorId] = useState<number | null>(null);
  const [forceRender, setForceRender] = useState(false);
  const editorRefs: any = useRef<Record<number, Editor | null>>({});
  const fileInputRef: any = useRef<HTMLInputElement>(null);

  const addPage = () => setPages((prev) => [...prev, createPage()]);

  const removePage = (id: number) => {
    if (pages.length === 1) return;
    setPages((prev) => prev.filter((p) => p.id !== id));
  };

  const handleUpdate = (id: number, content: string) => {
    console.log(`📝 Updating page ${id}:`, content);
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, content } : p)));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeEditor) return;

    const reader = new FileReader();
    reader.onload = () => {
      //   const base64 = reader.result;
      const blob = new Blob([reader.result as ArrayBuffer], {
        type: file.type,
      });
      const objectURL = URL.createObjectURL(blob);
      activeEditor
        .chain()
        .focus()
        .insertContent({
          type: 'resizableImage',
          attrs: { src: objectURL, width: '300px', height: 'auto' },
        })
        // .setImage({ src: base64 as string })
        .run();
    };
    reader.readAsArrayBuffer(file);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const throttledHandleUpdate = debounce((id: any, content: any) => {
    handleUpdate(id, content);
  }, 300);

  useEffect(() => {
    pages.forEach((page) => {
      if (editorRefs.current[page.id]) return; // Already initialized

      const container = document.getElementById(`page-${page.id}`);
      if (!container) return;

      const editor = new Editor({
        content: page.content,
        extensions: [
          StarterKit,
          TextAlign.configure({ types: ['heading', 'paragraph'] }),
          Image,
          ResizableImage,
        ],
        editorProps: {
          //   handlePaste(view, event) {
          //     const container = document.getElementById(`page-${page.id}`);
          //     const pastedText = event.clipboardData?.getData("text/plain") || "";
          //     const currentLength = view.state.doc.textContent.length;
          //     const pastedLength = pastedText.length;

          //     if (
          //       container &&
          //       currentLength + pastedLength > 4000 // adjust based on your testing
          //     ) {
          //       alert("Page limit reached. Please add a new page to continue.");
          //       event.preventDefault();
          //       return true;
          //     }

          //     return false;
          //   },
          handlePaste(view, event) {
            const container = document.getElementById(`page-${page.id}`);
            if (container && container.scrollHeight > PAGE_HEIGHT) {
              alert('⚠️ Cannot paste. Page is full. Add a new page.');
              event.preventDefault(); // Block paste
              return true;
            }
            return false;
          },
        },
        onUpdate: ({ editor }) => {
          const content = editor.getHTML();
          const container = document.getElementById(`page-${page.id}`);

          if (container) {
            const contentElement = document.getElementById(
              `content-${page.id}`
            );
            const height = contentElement?.getBoundingClientRect().height || 0;
            // const height = container.scrollHeight;
            const percent = Math.min((height / PAGE_HEIGHT) * 100, 100).toFixed(
              0
            );

            // Update percent text and bar
            const percentText = document.getElementById(`percent-${page.id}`);
            const bar = document.getElementById(`bar-${page.id}`);
            if (percentText) percentText.textContent = `${percent}%`;
            if (bar) (bar as HTMLElement).style.width = `${percent}%`;

            if (height > PAGE_HEIGHT) {
              alert('⚠️ Page is full. Add a new page.');
              //   editor.commands.undo(); // Prevent overflow
              return;
            }
          }
          throttledHandleUpdate(page.id, content);
          //   handleUpdate(page.id, content);

          //   if (container && container.scrollHeight <= PAGE_HEIGHT) {
          //     handleUpdate(page.id, content);
          //   } else if (container && container.scrollHeight > PAGE_HEIGHT) {
          //     // editor.commands.undo();
          //     alert("Page content too long");
          //   }
        },
        onFocus: () => {
          setActiveEditorId(page.id);
        },
      });

      setForceRender((prev) => !prev);

      editorRefs.current[page.id] = editor;
    });
  }, [pages]);

  const activeEditor: Editor | null =
    activeEditorId != null ? editorRefs.current[activeEditorId] : null;

  const ToolbarButton = ({
    onClick,
    icon: Icon,
    isActive,
    title,
  }: {
    onClick: () => void;
    icon: any;
    isActive?: boolean;
    title?: string;
  }) => (
    <button
      onClick={onClick}
      title={title}
      className={`p-2 rounded hover:bg-gray-200 ${
        isActive ? 'bg-gray-300' : ''
      }`}
    >
      <Icon size={18} />
    </button>
  );

  return (
    <div className="editor-container">
      {/* Sidebar */}
      <div className="page-thumbnails">
        {pages.map((page, index) => (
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
                __html: page.content.replace(
                  /<div class="resizable-image"([^>]*)><\/div>/g,
                  (_, attrs) => {
                    const srcMatch = attrs.match(/src="([^"]+)"/);
                    const widthMatch = attrs.match(/width="([^"]+)"/);
                    const heightMatch = attrs.match(/height="([^"]+)"/);

                    const src = srcMatch?.[1] ?? '';
                    const width = widthMatch?.[1] ?? '100px';
                    const height = heightMatch?.[1] ?? 'auto';

                    console.log('🖼️ Extracted image for preview', {
                      src,
                      width,
                      height,
                    });

                    return `<img src="${src}" style="width: ${width}; height: ${height}; object-fit: contain;" />`;
                  }
                ),
              }}
            ></div>
          </div>
        ))}
      </div>
      <div className="editor-wrapper">
        {/* Toolbar */}
        <div className="fixed top-0 left-0 w-full z-50 bg-white shadow flex items-center justify-center gap-2 px-4 py-2">
          {/* Text Formatting */}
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

          {/* Headings */}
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
          <ToolbarButton
            onClick={triggerFileInput}
            icon={ImageIcon}
            title="Upload Image"
          />
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleImageUpload}
            style={{ display: 'none' }}
          />

          {/* Lists */}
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

          {/* Text Align */}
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

          {/* Undo/Redo */}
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
          <div className="mx-4">
            <button className="add-page-button" onClick={addPage}>
              New Page
            </button>
            <button className="ml-4 add-page-button" onClick={addPage}>
              Save
            </button>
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
            {/* 🆕 Add progress meter UI */}
            <div id={`meter-${page.id}`} className="page-meter">
              Page usage: <span id={`percent-${page.id}`}>0%</span>
              <div className="meter-bar">
                <div id={`bar-${page.id}`} className="meter-fill"></div>
              </div>
            </div>
            <div id={`content-${page.id}`} className="editor-inner-content">
              <EditorContent
                editor={editorRefs.current[page.id] ?? undefined}
              />
            </div>
            {/* <EditorContent editor={editorRefs.current[page.id] ?? undefined} /> */}
          </div>
        ))}
      </div>
      {/* Right Series & Chapters Accordion */}
      <div className="w-[200px] p-4 bg-white border-l fixed right-0 top-10 h-screen overflow-y-scroll border-gray-200">
        <h2 className="text-xl font-bold mb-4">📚 Series & Chapters</h2>
        <div className="space-y-4">
          {[
            {
              title: 'Series One Foundation',
              chapters: ['Chapter One', 'Chapter Two'],
            },
            {
              title: 'Series Two Introduction',
              chapters: ['Chapter One', 'Chapter Two'],
            },
          ].map((series, idx) => (
            <div key={idx} className="border rounded shadow-sm">
              <button
                className="w-full px-4 py-3 text-left font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 focus:outline-none flex justify-between items-center"
                type="button"
                onClick={(e) => {
                  const content = e.currentTarget.nextElementSibling;
                  content?.classList.toggle('hidden');
                }}
              >
                {series.title}
                <span className="text-gray-400">▼</span>
              </button>
              <div className="hidden bg-white">
                <ul className="pl-6 pr-4 py-2 text-sm text-gray-800">
                  {series.chapters.map((ch, chIdx) => (
                    <li
                      key={chIdx}
                      className="py-1 cursor-pointer hover:text-blue-600"
                    >
                      {ch}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AddFormThree;
