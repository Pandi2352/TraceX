import { useState, useRef } from "react";
import { ChevronDown } from "lucide-react";

interface DropdownOption<T extends string = string> {
  value: T;
  label: string;
}

interface DropdownProps<T extends string = string> {
  options: DropdownOption<T>[];
  value: T;
  onChange: (value: T) => void;
  icon?: React.ReactNode;
  placeholder?: string;
  fullWidth?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  creatable?: boolean;
  onCreateOption?: (value: string) => void;
  createPlaceholder?: string;
}

export default function Dropdown<T extends string = string>({
  options,
  value,
  onChange,
  icon,
  placeholder,
  fullWidth,
  searchable,
  searchPlaceholder,
  creatable,
  onCreateOption,
  createPlaceholder,
}: DropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  const filteredOptions = (searchable || creatable) && inputValue
    ? options.filter((o) => o.label.toLowerCase().includes(inputValue.toLowerCase()))
    : options;

  const showCreateOption = creatable && inputValue && !options.some((o) => o.label.toLowerCase() === inputValue.toLowerCase());

  function handleCreate() {
    if (inputValue.trim()) {
      onCreateOption?.(inputValue.trim());
      onChange(inputValue.trim() as T);
      setInputValue("");
      setOpen(false);
    }
  }

  return (
    <div
      ref={ref}
      className={`relative ${fullWidth ? "w-full" : ""}`}
      onBlur={(e) => {
        if (!ref.current?.contains(e.relatedTarget as Node)) {
          setOpen(false);
          setInputValue("");
        }
      }}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md cursor-pointer bg-surface-2 border border-border text-sm text-text-primary hover:border-border-hover transition-colors duration-150 ${fullWidth ? "w-full" : ""}`}
      >
        {icon}
        <span className="flex-1 text-left">{selected?.label || placeholder || "Select"}</span>
        <ChevronDown
          size={13}
          className={`text-text-muted transition-transform duration-150 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 top-full mt-1 z-[60] py-1 rounded-md bg-surface-2 border border-border ${fullWidth ? "w-full" : "min-w-[140px]"}`}
        >
          {(searchable || creatable) && (
            <div className="px-2 pb-1.5 pt-0.5">
              <input
                autoFocus
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (creatable && showCreateOption) {
                      handleCreate();
                    } else if (filteredOptions.length > 0) {
                      onChange(filteredOptions[0].value);
                      setInputValue("");
                      setOpen(false);
                    }
                  }
                }}
                placeholder={searchPlaceholder || createPlaceholder || (creatable ? "Type to search or create..." : "Search...")}
                className="w-full px-2 py-1.5 rounded-md bg-surface-1 border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors placeholder:text-text-muted"
              />
            </div>
          )}

          <div className="max-h-[200px] overflow-y-auto">
            {filteredOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setInputValue("");
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 cursor-pointer text-sm transition-colors duration-100 ${
                  option.value === value
                    ? "bg-accent-muted text-accent font-medium"
                    : "text-text-secondary hover:bg-surface-3/60 hover:text-text-primary"
                }`}
              >
                {option.label}
              </button>
            ))}

            {showCreateOption && (
              <>
                {filteredOptions.length > 0 && <div className="my-1 border-t border-border" />}
                <button
                  type="button"
                  onClick={handleCreate}
                  className="w-full text-left px-3 py-1.5 cursor-pointer text-sm text-accent hover:bg-accent-muted transition-colors duration-100"
                >
                  Create "{inputValue}"
                </button>
              </>
            )}

            {filteredOptions.length === 0 && !showCreateOption && (
              <p className="px-3 py-1.5 text-xs text-text-muted">No matches</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
