import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import ResizableImageComponent from '@/components/ResizableImageComponent/ResizableImageComponent';

export const ResizableImage = Node.create({
  name: 'resizableImage',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      width: { default: 'auto' },
      height: { default: 'auto' },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div.resizable-image',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes({ class: 'resizable-image' }, HTMLAttributes),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageComponent);
  },
});
