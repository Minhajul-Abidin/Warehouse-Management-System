"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Bot, Send, User } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { answer } from "@/lib/assistant/engine";
import { backendData } from "@/lib/assistant/data";
import type { Answer } from "@/lib/assistant/types";

type Msg = {
  role: "user" | "bot";
  text: string;
  table?: Answer["table"];
  suggestions?: string[];
};

const START: Msg = {
  role: "bot",
  text: "Hi! I'm the warehouse assistant. I can look up products, stock, orders, purchase orders and suppliers, and build quick reports. I'm **read-only**: I can't change anything.",
  suggestions: [
    "What is low on stock?",
    "Overview",
    "Orders by status",
    "Top 5 ordered products",
    "Open purchase orders",
    "Summarise suppliers",
  ],
};

/** **bold** only; everything else is plain text (no HTML is ever injected). */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line
            .split(/(\*\*[^*]+\*\*)/g)
            .map((part, j) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <strong key={j}>{part.slice(2, -2)}</strong>
              ) : (
                <Fragment key={j}>{part}</Fragment>
              ),
            )}
        </Fragment>
      ))}
    </>
  );
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<Msg[]>([START]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  async function ask(q: string) {
    const text = q.trim();
    if (!text || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    setBusy(true);
    try {
      const a = await answer(text, backendData);
      setMessages((m) => [...m, { role: "bot", ...a }]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "bot",
          text: "I couldn't reach the backend. Is it running, and are you still logged in?",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Assistant"
        subtitle="Ask about stock, orders and suppliers (read-only)"
      />
      <div className="flex h-[calc(100vh-220px)] min-h-90 flex-col rounded-xl border border-gray-200 bg-white">
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  m.role === "user"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {m.role === "user" ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div
                className={`max-w-[85%] space-y-2 ${m.role === "user" ? "items-end" : ""}`}
              >
                <div
                  className={`rounded-2xl px-4 py-2.5 text-sm ${
                    m.role === "user"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-900"
                  }`}
                >
                  <Rich text={m.text} />
                </div>
                {m.table && (
                  <div className="overflow-x-auto rounded-lg border border-gray-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          {m.table.headers.map((h) => (
                            <th
                              key={h}
                              className="whitespace-nowrap px-3 py-2 font-medium"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {m.table.rows.map((r, ri) => (
                          <tr key={ri} className="border-t border-gray-100">
                            {r.map((c, ci) => (
                              <td
                                key={ci}
                                className="whitespace-nowrap px-3 py-1.5 text-gray-800"
                              >
                                {c}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {m.suggestions && i === messages.length - 1 && (
                  <div className="flex flex-wrap gap-2">
                    {m.suggestions.map((s) => (
                      <button
                        key={s}
                        onClick={() => ask(s)}
                        disabled={busy}
                        className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <div className="pl-11 text-sm text-gray-500">Looking that up…</div>
          )}
          <div ref={endRef} />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="flex gap-2 border-t border-gray-200 p-3"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask e.g. “what is low on stock?” or “status of SO-00012”"
            className="form-input flex-1"
            autoFocus
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Send size={16} /> Send
          </button>
        </form>
      </div>
    </>
  );
}
