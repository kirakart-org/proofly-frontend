import {
  Check,
  ChevronDown,
  CircleAlert,
  FileText,
  LayoutTemplate,
  LoaderCircle,
  Paperclip,
  Radio,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  WEBSITE_GENERATION_CREDIT_COST,
  type AICreditWallet,
} from "../../lib/ai-website-builder-api";
import type { GenerationTool } from "../../lib/builder/generation-tools";
import { consumeLandingPrompt } from "../../lib/landing-prompt";

export type AssistantMessage = { id: string; role: "assistant" | "user"; text: string };

export type GenerationProgress = {
  status: "connecting" | "running" | "completed" | "failed";
  connection: "connecting" | "connected" | "disconnected";
  currentStep: string;
  activity: string[];
  tools: GenerationTool[];
};

const ASSISTANT_SUGGESTIONS = [
  "Make the design more minimal",
  "Rewrite the hero headline",
  "Add a testimonials section",
  "Use a warmer colour palette",
];

function generationTitle(generation: GenerationProgress) {
  if (generation.status === "completed") return "Generation complete";
  if (generation.status === "failed") return "Generation failed";
  if (generation.status === "connecting") return "Connecting to generation progress…";
  return "Generating your website…";
}

function connectionLabel(connection: GenerationProgress["connection"]) {
  if (connection === "connected") return "Live progress connected";
  if (connection === "connecting") return "Connecting to live progress…";
  return "Live progress disconnected; recovering updates";
}

function toolIcon(tool: GenerationTool) {
  if (tool.id === "business_analysis") return Search;
  if (tool.id === "website_planner") return LayoutTemplate;
  if (tool.id === "content_generation") return FileText;
  return Sparkles;
}

function toolStatusLabel(status: GenerationTool["status"]) {
  if (status === "running") return "Running";
  if (status === "completed") return "Done";
  if (status === "failed") return "Failed";
  return "Waiting";
}

function GenerationToolCard({ tool }: { tool: GenerationTool }) {
  const [open, setOpen] = useState(tool.status === "running" || tool.status === "failed");
  const Icon = toolIcon(tool);

  useEffect(() => {
    if (tool.status === "running" || tool.status === "failed") setOpen(true);
  }, [tool.status]);

  return (
    <div className={`website-builder-tool is-${tool.status}`}>
      <button
        type="button"
        className="website-builder-tool-trigger"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="website-builder-tool-icon" aria-hidden="true">
          {tool.status === "running" ? <LoaderCircle size={13} className="website-builder-spin" /> : tool.status === "completed" ? <Check size={13} /> : tool.status === "failed" ? <CircleAlert size={13} /> : <Icon size={13} />}
        </span>
        <span className="website-builder-tool-copy">
          <strong className={tool.status === "running" ? "is-shimmer" : undefined}>{tool.label}</strong>
          <small>{tool.name}</small>
        </span>
        <span className="website-builder-tool-status">{toolStatusLabel(tool.status)}</span>
        <ChevronDown size={14} className={`website-builder-tool-chevron${open ? " is-open" : ""}`} aria-hidden="true" />
      </button>
      {open && <p className="website-builder-tool-detail">{tool.detail}</p>}
    </div>
  );
}

export function AssistantPanel({
  messages,
  onSend,
  onGenerate,
  onUndo,
  canUndo,
  busy,
  canGenerate,
  wallet,
  walletStatus,
  walletError,
  generation,
  onRetryWallet,
}: {
  messages: AssistantMessage[];
  onSend: (prompt: string) => void;
  onGenerate: () => void;
  onUndo: () => void;
  canUndo: boolean;
  busy: boolean;
  canGenerate: boolean;
  wallet: AICreditWallet | null;
  walletStatus: "loading" | "ready" | "error";
  walletError: string;
  generation: GenerationProgress | null;
  onRetryWallet: () => void;
}) {
  const [prompt, setPrompt] = useState(() => consumeLandingPrompt());
  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastAssistantMessageId = [...messages].reverse().find((message) => message.role === "assistant")?.id;
  const streaming = Boolean(generation && generation.status !== "completed" && generation.status !== "failed");

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    list.scrollTop = list.scrollHeight;
  }, [messages, busy, generation]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 132)}px`;
  }, [prompt]);

  function sendPrompt() {
    const value = prompt.trim();
    if (!value || busy) return;
    onSend(value);
    setPrompt("");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    sendPrompt();
  }

  return (
    <aside className="website-builder-assistant" aria-label="Website AI assistant">
      <header className="website-builder-assistant-header">
        <span className="website-builder-assistant-icon"><Sparkles size={16} /></span>
        <div>
          <strong>Assistant</strong>
          <small>Work with your business details</small>
        </div>
        <span className={`website-builder-assistant-live${streaming ? " is-live" : ""}`} aria-hidden="true" />
      </header>

      <div ref={listRef} className="website-builder-chat-messages" aria-live="polite" aria-relevant="additions">
        {messages.map((message) => message.role === "user" ? (
          <div key={message.id} className="website-builder-turn is-user">
            <p className="website-builder-message is-user">{message.text}</p>
          </div>
        ) : (
          <article key={message.id} className="website-builder-turn is-assistant">
            <span className="website-builder-turn-avatar" aria-hidden="true"><Sparkles size={13} /></span>
            <div className="website-builder-message-card">
              <p>{message.text}</p>
              {message.id === lastAssistantMessageId && (
                <button type="button" onClick={onUndo} disabled={!canUndo} className="website-builder-undo-message">
                  Undo this change
                </button>
              )}
            </div>
          </article>
        ))}

        {busy && !generation && (
          <div className="website-builder-turn is-assistant">
            <span className="website-builder-turn-avatar" aria-hidden="true"><Sparkles size={13} /></span>
            <p className="website-builder-message is-assistant">Updating your website…</p>
          </div>
        )}

        {generation && (
          <article className={`website-builder-turn is-assistant is-generation is-${generation.status}`}>
            <span className={`website-builder-turn-avatar${streaming ? " is-streaming" : ""}`} aria-hidden="true">
              {streaming ? <LoaderCircle size={13} className="website-builder-spin" /> : <Sparkles size={13} />}
            </span>
            <div className="website-builder-generation-status" role="status" aria-live="polite">
              <strong className={streaming ? "is-shimmer" : undefined}>{generationTitle(generation)}</strong>
              {generation.status === "failed" && generation.currentStep && (
                <span>{generation.currentStep}</span>
              )}
              <div className={`website-builder-tool is-connection is-${generation.connection}`}>
                <div className="website-builder-tool-trigger is-static">
                  <span className="website-builder-tool-icon" aria-hidden="true">
                    {generation.connection === "connecting" ? <LoaderCircle size={13} className="website-builder-spin" /> : <Radio size={13} />}
                  </span>
                  <span className="website-builder-tool-copy">
                    <strong>Live progress</strong>
                    <small>{connectionLabel(generation.connection)}</small>
                  </span>
                  <span className="website-builder-tool-status">
                    {generation.connection === "connected" ? "Connected" : generation.connection === "connecting" ? "Connecting" : "Recovering"}
                  </span>
                </div>
              </div>
              <div className="website-builder-tool-list">
                {generation.tools.map((tool) => <GenerationToolCard key={tool.id} tool={tool} />)}
              </div>
            </div>
          </article>
        )}
      </div>

      <form onSubmit={submit} className="website-builder-chat-form">
        <div className="website-builder-suggestions">
          {ASSISTANT_SUGGESTIONS.map((suggestion) => (
            <button key={suggestion} type="button" disabled={busy} onClick={() => onSend(suggestion)}>
              {suggestion}
            </button>
          ))}
        </div>
        <div className="website-builder-chat-composer">
          <textarea
            ref={textareaRef}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                sendPrompt();
              }
            }}
            placeholder="Describe a change to your website…"
            rows={1}
            aria-label="Describe a website change"
            disabled={busy}
          />
          <div className="website-builder-chat-composer-actions">
            <button type="button" aria-label="Attachments are not available" title="Attachments are not available" disabled>
              <Paperclip size={15} />
            </button>
            <button
              type="submit"
              disabled={busy || !prompt.trim()}
              className="website-builder-send-button"
              aria-label="Send message"
            >
              <Send size={14} />
            </button>
          </div>
        </div>
        <div className="website-builder-chat-footer">
          <div className="website-builder-generation-cost">
            <span>This generation costs {WEBSITE_GENERATION_CREDIT_COST} credits.</span>
            {walletStatus === "loading" && <span>Loading AI credit balance…</span>}
            {walletStatus === "error" && <span role="alert">{walletError}</span>}
            {walletStatus === "ready" && wallet && (
              <span>
                {wallet.total_available_credits} available
                {wallet.total_available_credits < WEBSITE_GENERATION_CREDIT_COST ? " — not enough to generate" : ""}
              </span>
            )}
            {walletStatus === "error" && (
              <button type="button" onClick={onRetryWallet}>Retry wallet</button>
            )}
          </div>
          <button type="button" className="website-builder-generate-button" disabled={busy || !canGenerate} onClick={onGenerate}>
            {busy ? <LoaderCircle size={13} className="website-builder-spin" aria-hidden="true" /> : <Sparkles size={13} aria-hidden="true" />}
            <span>{busy ? "Generating…" : "Generate website · 10 credits"}</span>
          </button>
        </div>
      </form>
    </aside>
  );
}
