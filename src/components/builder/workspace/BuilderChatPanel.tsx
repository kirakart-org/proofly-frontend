import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, ArrowUp, Check, Paperclip, RotateCcw, Square, Trash2, X } from "lucide-react";
import type { AgentRun, ChatMessage } from "../../../lib/builder/types";

const promptSuggestions = [
  "Change the primary color to purple",
  "Add a booking calendar",
  "Make the landing page responsive",
];

export function BuilderChatPanel({
  messages,
  run,
  busy,
  onSend,
  onStop,
  onClear,
  onRetry,
}: {
  messages: ChatMessage[];
  run: AgentRun;
  busy: boolean;
  onSend: (prompt: string, attachments: File[]) => void;
  onStop: () => void;
  onClear: () => void;
  onRetry: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, run.stage, run.progress]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || busy) return;
    onSend(draft.trim(), attachments);
    setDraft("");
    setAttachments([]);
  };

  const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");

  return (
    <aside className="builder-chat-panel">
      <header className="builder-chat-header">
        <div><span className="builder-chat-agent-icon">✳</span><div><strong>AI Agent</strong><small>Mock agent · local simulation</small></div></div>
        <button type="button" className="builder-icon-button" onClick={onClear} title="Clear conversation" aria-label="Clear conversation"><Trash2 size={15} /></button>
      </header>
      <div className="builder-chat-messages" ref={scrollRef} aria-live="polite">
        {messages.length === 0 && (
          <div className="builder-chat-welcome">
            <span className="builder-chat-agent-icon large">✳</span>
            <h3>What should we work on?</h3>
            <p>Ask for a design change or a new feature. This local agent updates the mock source and preview.</p>
            <div className="builder-suggestion-list">
              {promptSuggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => setDraft(suggestion)}>{suggestion}</button>)}
            </div>
          </div>
        )}
        {messages.map((message) => (
          <article className={`builder-chat-message is-${message.role}`} key={message.id}>
            {message.role === "assistant" && <span className="builder-chat-avatar">✳</span>}
            <div className="builder-chat-message-content">
              <span className="builder-chat-role">{message.role === "user" ? "You" : message.role === "system" ? "System" : "AI agent"}</span>
              <p>{message.content}</p>
              {message.attachments?.length ? <div className="builder-message-files">{message.attachments.map((file, index) => <span key={`${file.name}-${index}`}>{file.name}</span>)}</div> : null}
            </div>
          </article>
        ))}
        {busy && (
          <div className="builder-agent-progress" role="status">
            <div className="builder-agent-progress-title"><span className="builder-progress-spinner" />{run.stage || "Working on your request..."}</div>
            <div className="builder-progress-track"><span style={{ width: `${Math.min(100, run.progress)}%` }} /></div>
            <div className="builder-progress-caption"><span>Updating your project</span><span>{Math.min(100, run.progress)}%</span></div>
          </div>
        )}
        {!busy && run.status === "error" && (
          <div className="builder-agent-error" role="alert"><AlertCircle size={15} /><span>{run.error || "The mock operation failed."}</span><button type="button" onClick={onRetry}><RotateCcw size={13} /> Retry</button></div>
        )}
        {!busy && run.status === "stopped" && lastUserMessage && (
          <button type="button" className="builder-retry-link" onClick={onRetry}><RotateCcw size={13} /> Retry last request</button>
        )}
      </div>
      <form className="builder-chat-composer" onSubmit={submit}>
        {attachments.length > 0 && <div className="builder-chat-attachments">{attachments.map((file, index) => <span key={`${file.name}-${index}`}>{file.name}<button type="button" onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove ${file.name}`}><X size={12} /></button></span>)}</div>}
        <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder="Ask the agent to make a change..." aria-label="Message the AI agent" rows={3} disabled={busy} />
        <div className="builder-chat-composer-footer">
          <input ref={fileInput} hidden multiple type="file" onChange={(event) => setAttachments((current) => [...current, ...Array.from(event.target.files ?? [])])} />
          <button type="button" className="builder-chat-attach" onClick={() => fileInput.current?.click()} aria-label="Attach files" disabled={busy}><Paperclip size={15} /></button>
          {busy ? (
            <button type="button" className="builder-chat-send is-stop" onClick={onStop}><Square size={13} fill="currentColor" /> Stop</button>
          ) : (
            <button type="submit" className="builder-chat-send" disabled={!draft.trim()} aria-label="Send message"><ArrowUp size={16} /></button>
          )}
        </div>
        <small><Check size={11} /> Simulated changes are saved in this browser.</small>
      </form>
    </aside>
  );
}
