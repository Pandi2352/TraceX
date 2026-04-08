import { useState, useRef, useEffect } from "react";
import {
  MessageCircle,
  X,
  Send,
  Maximize2,
  Minimize2,
  Bot,
  User,
  Sparkles,
  Bug,
  BarChart3,
  Users,
  Calendar,
  Activity,
  Trash2,
  Copy,
  Check,
} from "lucide-react";
import { api } from "../../lib/api";

interface ChatMessage {
  id: string;
  role: "user" | "bot";
  content: string;
  time: string;
  loading?: boolean;
}

const quickActions = [
  { label: "Daily summary", icon: <Calendar size={13} />, action: "daily_summary" },
  { label: "Open bugs", icon: <Bug size={13} />, action: "my_bugs" },
  { label: "P0 critical", icon: <Sparkles size={13} />, action: "p0_bugs" },
  { label: "Team workload", icon: <Users size={13} />, action: "team_workload" },
  { label: "Weekly report", icon: <BarChart3 size={13} />, action: "weekly_report" },
  { label: "Project health", icon: <Activity size={13} />, action: "project_health" },
];

function getTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Simple markdown to HTML
function renderMarkdown(text: string) {
  return text
    // Tables
    .replace(/\|(.+)\|\n\|[-| :]+\|\n((?:\|.+\|\n?)*)/g, (_match, header, body) => {
      const headers = header.split("|").filter(Boolean).map((h: string) => `<th class="px-3 py-1.5 text-left text-xs font-semibold text-text-secondary border-b border-border">${h.trim()}</th>`).join("");
      const rows = body.trim().split("\n").map((row: string) => {
        const cells = row.split("|").filter(Boolean).map((c: string) => `<td class="px-3 py-1.5 text-xs text-text-secondary border-b border-border">${c.trim()}</td>`).join("");
        return `<tr class="hover:bg-surface-3/30">${cells}</tr>`;
      }).join("");
      return `<div class="my-2 rounded-md border border-border overflow-hidden"><table class="w-full text-sm"><thead><tr class="bg-surface-3/50">${headers}</tr></thead><tbody>${rows}</tbody></table></div>`;
    })
    // Bold
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-text-primary">$1</strong>')
    // Italic
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-surface-3/60 text-xs font-mono text-text-primary">$1</code>')
    // Headers
    .replace(/^### (.+)$/gm, '<p class="font-semibold text-text-primary mt-3 mb-1">$1</p>')
    .replace(/^## (.+)$/gm, '<p class="font-semibold text-text-primary text-sm mt-3 mb-1">$1</p>')
    // Bullet points
    .replace(/^[-•] (.+)$/gm, '<div class="flex items-start gap-1.5 ml-1"><span class="text-text-muted mt-1.5 shrink-0">•</span><span>$1</span></div>')
    // Line breaks
    .replace(/\n/g, "<br />");
}

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "bot",
      content: "Hi! I'm **TraceX Assistant** powered by AI. I can analyze your bugs, generate reports, and answer questions about your projects using real data from your workspace.\n\nTry a quick action below or ask me anything!",
      time: getTime(),
    },
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function handleCopy(id: string, content: string) {
    navigator.clipboard.writeText(content).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function getHistory() {
    return messages
      .filter((m) => m.id !== "welcome" && !m.loading)
      .map((m) => ({ role: m.role === "bot" ? "assistant" : "user", content: m.content }));
  }

  async function handleSend(text?: string) {
    const msg = text || input.trim();
    if (!msg) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: msg, time: getTime() };
    const loadingMsg: ChatMessage = { id: `b-${Date.now()}`, role: "bot", content: "", time: getTime(), loading: true };

    setMessages((prev) => [...prev, userMsg, loadingMsg]);
    setInput("");

    try {
      const data = await api.aiChat(msg, getHistory());
      setMessages((prev) => prev.map((m) =>
        m.id === loadingMsg.id ? { ...m, content: data.response, loading: false } : m
      ));
    } catch (err: any) {
      setMessages((prev) => prev.map((m) =>
        m.id === loadingMsg.id ? { ...m, content: `Error: ${err.message || "Failed to get response"}`, loading: false } : m
      ));
    }
  }

  async function handleQuickAction(action: string, label: string) {
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: label, time: getTime() };
    const loadingMsg: ChatMessage = { id: `b-${Date.now()}`, role: "bot", content: "", time: getTime(), loading: true };

    setMessages((prev) => [...prev, userMsg, loadingMsg]);

    try {
      const data = await api.aiQuickAction(action);
      setMessages((prev) => prev.map((m) =>
        m.id === loadingMsg.id ? { ...m, content: data.response, loading: false } : m
      ));
    } catch (err: any) {
      setMessages((prev) => prev.map((m) =>
        m.id === loadingMsg.id ? { ...m, content: `Error: ${err.message || "Failed to get response"}`, loading: false } : m
      ));
    }
  }

  function clearChat() {
    setMessages([{
      id: "welcome",
      role: "bot",
      content: "Chat cleared. How can I help you?",
      time: getTime(),
    }]);
  }

  const panelWidth = expanded ? "w-[720px]" : "w-[420px]";
  const panelHeight = expanded ? "h-[85vh]" : "h-[600px]";

  return (
    <>
      {/* Floating button */}
      {!open && (
        <button
          onClick={() => { setOpen(true); setTimeout(() => inputRef.current?.focus(), 100); }}
          className="fixed bottom-14 right-6 z-50 w-12 h-12 rounded-md bg-accent hover:bg-accent-hover text-white flex items-center justify-center cursor-pointer transition-all duration-200"
        >
          <MessageCircle size={22} />
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-success rounded-full border-2 border-white" />
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div className={`fixed bottom-14 right-6 z-50 ${panelWidth} ${panelHeight} flex flex-col rounded-md bg-white border border-border transition-all duration-200`}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-accent rounded-t-md shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-md bg-white/20 flex items-center justify-center">
                <Bot size={16} className="text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">TraceX Assistant</p>
                <p className="text-[10px] text-white/60">Powered by Gemini AI</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={clearChat} className="w-7 h-7 flex items-center justify-center cursor-pointer text-white/60 hover:text-white transition-colors" title="Clear chat"><Trash2 size={13} /></button>
              <button onClick={() => setExpanded(!expanded)} className="w-7 h-7 flex items-center justify-center cursor-pointer text-white/60 hover:text-white transition-colors">{expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</button>
              <button onClick={() => setOpen(false)} className="w-7 h-7 flex items-center justify-center cursor-pointer text-white/60 hover:text-white transition-colors"><X size={16} /></button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex gap-2.5 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${msg.role === "bot" ? "bg-accent/10" : "bg-surface-3"}`}>
                  {msg.role === "bot" ? <Bot size={14} className="text-accent" /> : <User size={14} className="text-text-muted" />}
                </div>
                <div className={`flex-1 min-w-0 ${msg.role === "user" ? "flex flex-col items-end" : ""}`}>
                  {msg.loading ? (
                    <div className="px-3 py-2.5 rounded-md bg-surface-1 inline-block">
                      <div className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce [animation-delay:0ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce [animation-delay:150ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce [animation-delay:300ms]" />
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`inline-block px-3 py-2 rounded-md text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-accent text-white max-w-[85%]"
                          : "bg-surface-1 text-text-secondary max-w-full"
                      }`}
                      dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }}
                    />
                  )}
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-[10px] text-text-muted">{msg.time}</p>
                    {msg.role === "bot" && !msg.loading && (
                      <button
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="flex items-center gap-1 text-[10px] text-text-muted cursor-pointer hover:text-text-secondary transition-colors"
                      >
                        {copiedId === msg.id ? <><Check size={10} className="text-success" /> Copied</> : <><Copy size={10} /> Copy</>}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick actions */}
          {messages.length <= 2 && (
            <div className="px-4 py-2 border-t border-border bg-surface-1 shrink-0">
              <p className="text-[10px] text-text-muted mb-1.5">Quick actions</p>
              <div className="flex flex-wrap gap-1.5">
                {quickActions.map((qa) => (
                  <button
                    key={qa.action}
                    onClick={() => handleQuickAction(qa.action, qa.label)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md cursor-pointer text-xs text-text-secondary bg-white border border-border hover:border-accent hover:text-accent transition-colors duration-150"
                  >
                    {qa.icon} {qa.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <div className="px-4 py-3 border-t border-border shrink-0">
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-2 px-3 py-2.5 rounded-md bg-surface-1 border border-border focus-within:border-accent transition-colors">
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Ask about bugs, projects, team..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleSend(); }}
                  className="flex-1 bg-transparent outline-none text-sm text-text-primary placeholder:text-text-muted"
                />
              </div>
              <button
                onClick={() => handleSend()}
                disabled={!input.trim()}
                className={`w-9 h-9 rounded-md flex items-center justify-center transition-colors duration-150 ${input.trim() ? "bg-accent hover:bg-accent-hover text-white cursor-pointer" : "bg-surface-3 text-text-muted cursor-not-allowed"}`}
              >
                <Send size={15} />
              </button>
            </div>
            <p className="text-[10px] text-text-muted mt-1.5 text-center">TraceX Assistant · Powered by Gemini AI · Analyzes real data</p>
          </div>
        </div>
      )}
    </>
  );
}
