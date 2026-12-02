import { useState } from "react";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { DeskFlowClient } from "../lib/api";

interface ChatMsg {
  role: "user" | "assistant";
  text: string;
  action?: string;
}

export function AiCopilotWidget({
  isVi,
  client,
  onExecuted,
}: {
  isVi: boolean;
  client: DeskFlowClient;
  onExecuted: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      text: isVi
        ? "Xin chào! Mình là DeskFlow AI Copilot. Bạn có thể bảo mình đổi màu LED, bật Focus 25p, tạo ghi chú, mở game ESP32 hoặc thêm lịch nhanh."
        : "Hi! I'm DeskFlow AI Copilot. Ask me to change LED colors, start Focus 25m, create notes, switch ESP32 game mode, or quick-add events.",
    },
  ]);

  const sendMessage = async () => {
    const msg = input.trim();
    if (!msg || busy) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: msg }]);
    setBusy(true);
    const r = await client.sendAiCopilotMessage(msg);
    setBusy(false);
    if (r.ok && r.data) {
      const act = r.data.action && r.data.action !== "none" ? r.data.action : undefined;
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: r.data.reply || "OK", action: act },
      ]);
      if (act) onExecuted();
    } else {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: r.error || (isVi ? "Không thể kết nối AI Copilot." : "AI Copilot unreachable."),
        },
      ]);
    }
  };

  return (
    <>
      {open && (
        <div className="fixed bottom-20 right-5 z-50 flex h-96 w-80 sm:w-96 flex-col overflow-hidden rounded-2xl border border-[#27272A] bg-[#0C0C0F] shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#1E1E24] bg-[#111114] px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-white" />
              <span className="text-xs font-semibold text-white">DeskFlow AI Copilot</span>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 leading-relaxed ${
                    m.role === "user"
                      ? "bg-white text-black font-medium"
                      : "border border-[#222226] bg-[#141418] text-zinc-200"
                  }`}
                >
                  {m.text}
                </div>
                {m.action && (
                  <span className="mt-1 rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                    ⚡ {m.action}
                  </span>
                )}
              </div>
            ))}
            {busy && (
              <div className="text-[11px] text-zinc-500">
                {isVi ? "AI đang xử lý..." : "Thinking..."}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 border-t border-[#1E1E24] bg-[#111114] p-2.5">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void sendMessage()}
              placeholder={isVi ? "VD: Bật LED xanh thở..." : "e.g. Set blue breathing LED..."}
              className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-500"
            />
            <button
              disabled={busy}
              onClick={() => void sendMessage()}
              className="rounded-lg bg-white p-2 text-black transition hover:bg-zinc-200 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        title="DeskFlow AI Copilot"
        className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-[#2E2E36] bg-[#141418] text-white shadow-2xl transition hover:scale-105 hover:border-white"
      >
        <Bot className="h-5 w-5" />
      </button>
    </>
  );
}
