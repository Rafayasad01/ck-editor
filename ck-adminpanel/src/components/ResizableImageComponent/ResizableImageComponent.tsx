import React from "react";
import { NodeViewWrapper, NodeViewContent } from "@tiptap/react";
import { Resizable } from "re-resizable";

const ResizableImageComponent = ({ node, updateAttributes }: any) => {
  const { src, width, height } = node.attrs;

  return (
    <NodeViewWrapper className="resizable-image">
      <Resizable
        defaultSize={{
          width: width || "auto",
          height: height || "auto",
        }}
        onResizeStop={(e, direction, ref, d) => {
          updateAttributes({
            width: ref.style.width,
            height: ref.style.height,
          });
        }}
      >
        <img
          src={src}
          alt="Resizable"
          style={{ width: "100%", height: "100%" }}
        />
      </Resizable>
    </NodeViewWrapper>
  );
};

export default ResizableImageComponent;
