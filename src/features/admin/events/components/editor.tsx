"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

function storyContent(story: string) {
  try {
    const doc = JSON.parse(story);
    if (doc.type === "doc") return doc;
  } catch {}
  return {
    type: "doc",
    content: story.split("\n").map((text) => ({
      type: "paragraph",
      content: text ? [{ type: "text", text }] : [],
    })),
  };
}

export function Editor({
  value,
  onChange,
  editable,
}: {
  value: string;
  onChange: (value: string) => void;
  editable: boolean;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: false }),
    ],
    content: storyContent(value),
    immediatelyRender: false,
    editable,
    editorProps: {
      attributes: {
        "aria-label": "Event story",
        class: "event-story min-h-36 px-3 py-2 focus:outline-none",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor }) => onChange(JSON.stringify(editor.getJSON())),
  });
  return (
    <div className="admin-card">
      {editable && (
        <div className="flex flex-wrap gap-1 border-b border-[var(--admin-line)] p-2">
          <button
            className="admin-button"
            type="button"
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            Bold
          </button>
          <button
            className="admin-button"
            type="button"
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            Italic
          </button>
          <button
            className="admin-button"
            type="button"
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 2 }).run()
            }
          >
            Heading
          </button>
          <button
            className="admin-button"
            type="button"
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            List
          </button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
