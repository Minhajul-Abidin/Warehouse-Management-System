"use client";

import { useEffect, useRef, useState } from "react";
import { Brain, Send, SquarePen } from "lucide-react";
import { ChatMessage, type ChatMsg } from "./ChatMessage";
import { mockAIResponse } from "@/lib/ai-mock";

let counter = 0;
function newId() {
  counter += 1;
  return `msg-${Date.now()}-${counter}`;
}

const PROMPTS = [
  "Which products need reordering?",
  "Show my top-selling products",
  "Analyze supplier performance",
  "What's my revenue trend?",
  "Forecast next week's orders",
];

export function ChatInterface() {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll on new message or thinking state
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  // Auto-grow textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 128) + "px";
  }, [input]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || thinking) return;

    setMessages((prev) => [
      ...prev,
      { id: newId(), role: "user", content: trimmed },
    ]);
    setInput("");
    setThinking(true);

    const response = await mockAIResponse(trimmed);

    setThinking(false);
    setMessages((prev) => [
      ...prev,
      { id: newId(), role: "assistant", content: response },
    ]);
  }

  function reset() {
    setMessages([]);
    setInput("");
    setThinking(false);
  }

  return (
    <div className="flex flex-1 flex-col min-h-0">
      {/* Thin header */}
      <div className="border-b border-slate-200 bg-white px-4 py-2.5 md:px-6">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-100 text-blue-600">
              <Brain size={18} />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                AI Analysis
              </p>
              <p className="text-[11px] text-slate-500">
                Analyzing your warehouse data
              </p>
            </div>
          </div>
          {messages.length > 0 && (
            <button
              onClick={reset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <SquarePen size={13} /> New chat
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 md:px-6"
      >
        <div className="mx-auto max-w-3xl">
          {messages.length === 0 ? (
            <EmptyState onPrompt={(p) => send(p)} />
          ) : (
            <div className="space-y-4">
              {messages.map((m) => (
                <ChatMessage key={m.id} message={m} />
              ))}
              {thinking && <ThinkingBubble />}
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-slate-200 bg-white p-3 pb-16 lg:p-4 lg:pb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-slate-300 bg-white p-1.5 shadow-sm focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100"
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            placeholder="Ask about inventory, orders, or suppliers…"
            className="max-h-32 min-h-9 flex-1 resize-none overflow-y-auto bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={!input.trim() || thinking}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            aria-label="Send"
          >
            <Send size={15} />
          </button>
        </form>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[10px] text-slate-400">
          Demo responses · data from your warehouse
        </p>
      </div>
    </div>
  );
}

function EmptyState({ onPrompt }: { onPrompt: (p: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center px-2 py-8 text-center md:py-16">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-blue-100 text-blue-600">
        <Brain size={28} />
      </div>
      <h2 className="text-lg font-semibold text-slate-900">WMS AI Assistant</h2>
      <p className="mt-1 max-w-md text-sm text-slate-500">
        Ask anything about your inventory, orders, or suppliers. I&aposll
        analyze your data and give you actionable insights.
      </p>
      <div className="mt-6 grid w-full max-w-md gap-2 sm:grid-cols-2">
        {PROMPTS.map((p) => (
          <button
            key={p}
            onClick={() => onPrompt(p)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-medium text-slate-700 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50/50"
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div className="flex gap-2.5 md:gap-3">
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-600 text-white">
        <Brain size={15} />
      </div>
      <div className="rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-200">
        <div className="flex items-center gap-1">
          {[0, 150, 300].map((delay) => (
            <span
              key={delay}
              className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
