"use client";

import {
  useState,
  forwardRef,
  useImperativeHandle,
  useRef,
  useEffect,
} from "react";
import { Square } from "lucide-react";
import Message from "./Message";
import Composer from "./Composer";
import { cls } from "./utils";

function ThinkingMessage({ onPause }) {
  return (
    <Message role="assistant" boxed>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]"></div>
          <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]"></div>
          <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground"></div>
        </div>
        <span className="text-sm text-muted-foreground">AI is thinking...</span>
        <button
          onClick={onPause}
          className="ml-auto inline-flex items-center gap-1 rounded-full border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-secondary"
        >
          <Square className="h-3 w-3" /> Pause
        </button>
      </div>
    </Message>
  );
}

const ChatPane = forwardRef(function ChatPane(
  { conversation, onSend, isThinking, onPauseThinking },
  ref,
) {
  const [busy, setBusy] = useState(false);
  const composerRef = useRef(null);
  const scrollRef = useRef(null);
  const composerWrapRef = useRef(null);
  const [composerHeight, setComposerHeight] = useState(0);

  useImperativeHandle(
    ref,
    () => ({
      insertTemplate: (templateContent) => {
        composerRef.current?.insertTemplate(templateContent);
      },
    }),
    [],
  );

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [conversation?.messages?.length, isThinking]);

  useEffect(() => {
    const el = composerWrapRef.current;
    if (!el) return;

    // Measure immediately so first paint has correct padding
    setComposerHeight(el.getBoundingClientRect().height);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setComposerHeight(entry.contentRect.height);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!conversation) return null;

  const messages = Array.isArray(conversation.messages)
    ? conversation.messages
    : [];

  const tokensTotal = conversation.tokensTotal || 0;
  const tokensInput = conversation.tokensInput || 0;
  const tokensOutput = conversation.tokensOutput || 0;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {/* Scrollable message list — extends behind the floating composer */}
      <div
        ref={scrollRef}
        // Fallback (~160px) = single-line composer (136px) + buffer (24px)
        style={{ paddingBottom: Math.max(composerHeight + 24, 160) }}
        className="scrollbar-stone min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8"
      >
        {/* Wrap EVERYTHING in a centering container */}
        <div className="mx-auto max-w-3xl">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="rounded-2xl bg-card/60 p-8 text-center text-sm text-muted-foreground">
                <div className="mb-2 text-2xl">👋</div>
                No messages yet. Say hello to start.
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.map((m) => (
                <Message key={m.id} role={m.role} thinking={m.thinking}>
                  <div className="whitespace-pre-wrap">{m.content}</div>
                </Message>
              ))}
              {isThinking && <ThinkingMessage onPause={onPauseThinking} />}
            </div>
          )}
        </div>
      </div>

      {/* Floating composer overlay */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20">
        <div ref={composerWrapRef} className="pointer-events-auto px-4 pb-5">
          <Composer
            ref={composerRef}
            onSend={async (text) => {
              if (!text.trim()) return;
              setBusy(true);
              await onSend?.(text);
              setBusy(false);
            }}
            busy={busy}
            tokensTotal={tokensTotal}
            tokensInput={tokensInput}
            tokensOutput={tokensOutput}
          />
        </div>
      </div>
    </div>
  );
});

export default ChatPane;
