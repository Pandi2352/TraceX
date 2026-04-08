import { useRef, useState } from "react";
import {
  Bold,
  Italic,
  Code,
  List,
  ListOrdered,
  Link2,
  Image,
  Minus,
  Clipboard,
} from "lucide-react";

interface RichEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
  images: string[];
  onImagesChange: (images: string[]) => void;
}

export default function RichEditor({
  value: _value,
  onChange,
  placeholder,
  minHeight = "150px",
  images,
  onImagesChange,
}: RichEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  function exec(command: string, val?: string) {
    document.execCommand(command, false, val);
    editorRef.current?.focus();
    syncContent();
  }

  function syncContent() {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            const dataUrl = ev.target?.result as string;
            onImagesChange([...images, dataUrl]);

            // Insert image placeholder in editor
            const img = `<div class="my-2"><img src="${dataUrl}" class="max-w-full max-h-[300px] rounded-md border border-[#DADDE2]" /></div>`;
            document.execCommand("insertHTML", false, img);
            syncContent();
          };
          reader.readAsDataURL(file);
        }
        return;
      }
    }
  }

  function insertLink() {
    if (linkUrl.trim()) {
      exec("insertHTML", `<a href="${linkUrl}" class="text-[#1E5185] underline" target="_blank">${linkUrl}</a>&nbsp;`);
      setLinkUrl("");
      setShowLinkInput(false);
    }
  }

  function insertCodeBlock() {
    exec("insertHTML", '<pre class="my-2 px-3 py-2 bg-[#f4f5f7] border border-[#DADDE2] rounded-md font-mono text-xs text-[#5C6370] whitespace-pre-wrap">// paste code here</pre><p><br></p>');
  }

  return (
    <div className="rounded-md border border-border bg-white overflow-hidden focus-within:border-accent transition-colors">
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-border bg-surface-1 flex-wrap">
        <button type="button" onClick={() => exec("bold")} className="w-7 h-7 flex items-center justify-center cursor-pointer text-text-muted hover:text-text-primary hover:bg-surface-3/60 rounded-md transition-colors" title="Bold">
          <Bold size={14} />
        </button>
        <button type="button" onClick={() => exec("italic")} className="w-7 h-7 flex items-center justify-center cursor-pointer text-text-muted hover:text-text-primary hover:bg-surface-3/60 rounded-md transition-colors" title="Italic">
          <Italic size={14} />
        </button>
        <button type="button" onClick={() => exec("insertUnorderedList")} className="w-7 h-7 flex items-center justify-center cursor-pointer text-text-muted hover:text-text-primary hover:bg-surface-3/60 rounded-md transition-colors" title="Bullet List">
          <List size={14} />
        </button>
        <button type="button" onClick={() => exec("insertOrderedList")} className="w-7 h-7 flex items-center justify-center cursor-pointer text-text-muted hover:text-text-primary hover:bg-surface-3/60 rounded-md transition-colors" title="Numbered List">
          <ListOrdered size={14} />
        </button>
        <div className="w-px h-4 bg-border mx-1" />
        <button type="button" onClick={insertCodeBlock} className="w-7 h-7 flex items-center justify-center cursor-pointer text-text-muted hover:text-text-primary hover:bg-surface-3/60 rounded-md transition-colors" title="Code Block">
          <Code size={14} />
        </button>
        <button type="button" onClick={() => exec("insertHorizontalRule")} className="w-7 h-7 flex items-center justify-center cursor-pointer text-text-muted hover:text-text-primary hover:bg-surface-3/60 rounded-md transition-colors" title="Divider">
          <Minus size={14} />
        </button>
        <div className="w-px h-4 bg-border mx-1" />
        <button type="button" onClick={() => setShowLinkInput(!showLinkInput)} className={`w-7 h-7 flex items-center justify-center cursor-pointer rounded-md transition-colors ${showLinkInput ? "text-accent bg-accent-muted" : "text-text-muted hover:text-text-primary hover:bg-surface-3/60"}`} title="Insert Link">
          <Link2 size={14} />
        </button>
        <div className="w-px h-4 bg-border mx-1" />
        <div className="flex items-center gap-1 text-[10px] text-text-muted ml-auto">
          <Clipboard size={11} />
          <span>Paste screenshots directly</span>
        </div>
      </div>

      {/* Link input */}
      {showLinkInput && (
        <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-surface-1">
          <input
            type="text"
            placeholder="https://..."
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); insertLink(); } }}
            className="flex-1 px-2 py-1 rounded-md bg-white border border-border text-xs text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted"
          />
          <button type="button" onClick={insertLink} className="px-2 py-1 rounded-md cursor-pointer bg-accent text-white text-xs font-medium transition-colors hover:bg-accent-hover">
            Insert
          </button>
          <button type="button" onClick={() => { setShowLinkInput(false); setLinkUrl(""); }} className="cursor-pointer text-text-muted hover:text-text-primary text-xs">
            Cancel
          </button>
        </div>
      )}

      {/* Editable area */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={syncContent}
        onPaste={handlePaste}
        data-placeholder={placeholder || "Write here... paste screenshots with Ctrl+V"}
        className="px-4 py-3 text-sm text-text-primary outline-none overflow-y-auto [&:empty]:before:content-[attr(data-placeholder)] [&:empty]:before:text-text-muted"
        style={{ minHeight }}
      />

      {/* Pasted images preview */}
      {images.length > 0 && (
        <div className="px-4 py-2 border-t border-border bg-surface-1">
          <p className="text-[10px] text-text-muted mb-1.5 flex items-center gap-1">
            <Image size={11} /> {images.length} screenshot{images.length !== 1 && "s"} attached
          </p>
          <div className="flex gap-2 flex-wrap">
            {images.map((img, i) => (
              <div key={i} className="relative group">
                <img src={img} className="h-14 rounded-md border border-border" />
                <button
                  type="button"
                  onClick={() => onImagesChange(images.filter((_, j) => j !== i))}
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-error text-white flex items-center justify-center text-[10px] cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
