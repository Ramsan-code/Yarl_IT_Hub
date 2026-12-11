import { createElement, type ReactNode } from "react";

type Node = {
  type?: string;
  text?: string;
  attrs?: { level?: number; href?: string };
  marks?: Node[];
  content?: Node[];
};
const elements: Record<string, string> = {
  paragraph: "p",
  bulletList: "ul",
  orderedList: "ol",
  listItem: "li",
  blockquote: "blockquote",
  codeBlock: "pre",
  hardBreak: "br",
  horizontalRule: "hr",
  bold: "strong",
  italic: "em",
  strike: "s",
  code: "code",
  underline: "u",
};

function render(node: Node, key: number, depth = 0): ReactNode {
  if (depth > 32 || !node || typeof node !== "object") return null;
  if (node.type === "text") {
    if (typeof node.text !== "string") return null;
    return (Array.isArray(node.marks) ? node.marks : []).reduce<ReactNode>(
      (child, mark) => {
        const type = mark?.type ?? "";
        const tag = Object.hasOwn(elements, type) ? elements[type] : undefined;
        return tag ? createElement(tag, null, child) : child;
      },
      node.text,
    );
  }
  const type = node.type ?? "";
  const tag =
    type === "heading"
      ? `h${[2, 3, 4].includes(Number(node.attrs?.level)) ? node.attrs?.level : 2}`
      : Object.hasOwn(elements, type)
        ? elements[type]
        : "div";
  if (tag === "br" || tag === "hr") return createElement(tag, { key });
  return createElement(
    tag,
    { key },
    Array.isArray(node.content)
      ? node.content.map((child, index) => render(child, index, depth + 1))
      : null,
  );
}

export function Story({ value }: { value: string }) {
  try {
    const doc: Node = JSON.parse(value);
    if (doc.type === "doc" && Array.isArray(doc.content))
      return (
        <div className="event-story">
          {doc.content.map((child, index) => render(child, index))}
        </div>
      );
  } catch {}
  return <p className="whitespace-pre-wrap">{value}</p>;
}
