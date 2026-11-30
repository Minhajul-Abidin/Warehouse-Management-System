import { Sparkles, User } from "lucide-react";

export type ChatMsg = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export function ChatMessage({ message }: { message: ChatMsg }) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex gap-2.5 md:gap-3 ${isUser ? "flex-row-reverse" : ""}`}
    >
      <div
        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
          isUser ? "bg-slate-200 text-slate-700" : "bg-blue-600 text-white"
        }`}
      >
        {isUser ? <User size={15} /> : <Sparkles size={15} />}
      </div>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed md:max-w-[75%] ${
          isUser
            ? "bg-blue-600 text-white"
            : "bg-white text-slate-800 ring-1 ring-slate-200"
        }`}
      >
        <div className="whitespace-pre-wrap `break-words`">
          {message.content}
        </div>
      </div>
    </div>
  );
}
