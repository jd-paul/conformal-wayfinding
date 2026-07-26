"use client";

import {
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
  useEffect,
} from "react";
import { flushSync } from "react-dom";
import { Send, Loader2, Plus, Mic } from "lucide-react";
import ComposerActionsPopover from "./ComposerActionsPopover";
import { cls } from "./utils";

const Composer = forwardRef(function Composer(
  { onSend, busy, tokensTotal = 0, tokensInput = 0, tokensOutput = 0 },
  ref,
) {
  const [value, setValue] = useState("");
  const [sending, setSending] = useState(false);
  const [lineCount, setLineCount] = useState(1);
  const inputRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) {
      const textarea = inputRef.current;
      const lineHeight = 24;
      const minHeight = 24;

      textarea.style.height = "auto";
      const scrollHeight = textarea.scrollHeight;
      const calculatedLines = Math.max(1, Math.ceil(scrollHeight / lineHeight));

      setLineCount(calculatedLines);

      if (calculatedLines <= 12) {
        textarea.style.height = `${Math.max(minHeight, scrollHeight)}px`;
        textarea.style.overflowY = "hidden";
      } else {
        textarea.style.height = `${12 * lineHeight}px`;
        textarea.style.overflowY = "auto";
      }
    }
  }, [value]);

  useImperativeHandle(
    ref,
    () => ({
      insertTemplate: (templateContent) => {
        setValue((prev) => {
          const newValue = prev
            ? `${prev}\n\n${templateContent}`
            : templateContent;
          setTimeout(() => {
            inputRef.current?.focus();
            const length = newValue.length;
            inputRef.current?.setSelectionRange(length, length);
          }, 0);
          return newValue;
        });
      },
      focus: () => {
        inputRef.current?.focus();
      },
    }),
    [],
  );

  async function handleSend() {
    if (!value.trim() || sending) return;
    setSending(true);
    // Clear immediately so the UI feels snappy — don't wait for the bot.
    flushSync(() => {
      setValue("");
    });
    try {
      await onSend?.(value);
    } finally {
      requestAnimationFrame(() => inputRef.current?.focus());
      setSending(false);
    }
  }

  const hasContent = value.trim().length > 0;

  return (
    <div className="p-1">
      <div
        className={cls(
          "mx-auto flex flex-col rounded-[2rem] border bg-card/80 backdrop-blur-xl shadow-lg transition-all duration-200",
          "max-w-2xl border-border hover:border-ring",
          "focus-within:border-ring", // Brighter border on focus
          "outline-none",
        )}
      >
        {/* Textarea area - grows upward */}
        <div className="flex-1 px-5 pt-5 pb-2">
          <textarea
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="How can I help you today?"
            rows={1}
            className={cls(
              "w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground transition-all duration-200",
              "min-h-[24px] text-left leading-6",
            )}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
        </div>

        {/* Bottom toolbar: + on left, tokens in middle, send on right */}
        <div className="flex items-center justify-between px-4 pb-4">
          <div className="flex items-center gap-3">
            <ComposerActionsPopover>
              <button
                className="inline-flex shrink-0 items-center justify-center rounded-full p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                title="Add attachment"
              >
                <Plus className="h-5 w-5" />
              </button>
            </ComposerActionsPopover>

            <span className="text-[11px] text-muted-foreground tabular-nums select-none">
              {tokensTotal.toLocaleString()} total ·{" "}
              {tokensInput.toLocaleString()} in ·{" "}
              {tokensOutput.toLocaleString()} out
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={handleSend}
              disabled={sending || busy || !hasContent}
              className={cls(
                "inline-flex shrink-0 items-center justify-center rounded-full p-2.5 transition-colors",
                hasContent
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-secondary text-muted-foreground cursor-not-allowed",
              )}
            >
              {sending || busy ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

export default Composer;
