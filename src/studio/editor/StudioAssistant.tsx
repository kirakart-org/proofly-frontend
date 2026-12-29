import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { applyStudioAssistant } from "../data/assistant";
import type { StudioData } from "../library/config";
import { useStudioPuck, useStudioSession } from "./use-studio";

const suggestions = [
  "Make the website more premium",
  "Improve the hero section",
  "Change the website to a minimal design",
  "Add a testimonials section",
  "Improve the website copy",
];

type ChatMessage = { id: string; role: "user" | "assistant"; text: string };

export function StudioAssistant() {
  const session = useStudioSession();
  const dispatch = useStudioPuck((s) => s.dispatch);
  const data = useStudioPuck((s) => s.appState.data) as StudioData;
  const selected = useStudioPuck((s) => s.selectedItem?.type ?? null);
  const generation = session.generation;
  const [request, setRequest] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "welcome", role: "assistant", text: "I can change style, sections and copy. Manual editing stays available." },
  ]);
  const [confirm, setConfirm] = useState<string | null>(null);

  if (!generation?.authenticated) {
    return <p className="studio-hint">Sign in to use the AI assistant.</p>;
  }

  const remember = (role: ChatMessage["role"], text: string) => {
    setMessages((current) => [...current, { id: `${Date.now()}-${current.length}`, role, text }]);
  };

  const apply = (text: string) => {
    const prompt = text.trim();
    if (!prompt) return;
    remember("user", selected ? `${prompt} (${selected})` : prompt);
    const result = applyStudioAssistant(data, prompt, selected);
    if (result.kind === "updated") {
      dispatch({ type: "setData", data: () => result.data as never, recordHistory: true });
      remember("assistant", result.message);
      setConfirm(null);
      setRequest("");
      return;
    }
    if (result.kind === "regenerate") {
      setConfirm(result.prompt);
      remember("assistant", "This creates a new website from your business details and uses AI credits.");
      return;
    }
    remember("assistant", result.message);
  };

  const regenerate = () => {
    if (!confirm) return;
    generation.setPrompt(confirm);
    void generation.generate();
    remember("assistant", "Generating a new website. The current page can be restored with undo after it opens.");
    setConfirm(null);
  };

  return (
    <section className="studio-assistant" aria-label="AI assistant">
      <header className="studio-assistant__head">
        <Sparkles size={14} />
        <div>
          <strong>AI assistant</strong>
          <p>{selected ? `Editing the selected ${selected} section.` : "Select a section to edit it in context."}</p>
        </div>
      </header>
      <div className="studio-assistant__history" role="log">
        {messages.map((message) => (
          <p key={message.id} data-role={message.role}>{message.text}</p>
        ))}
      </div>
      <div className="studio-assistant__chips">
        {suggestions.map((item) => (
          <button key={item} type="button" onClick={() => apply(item)}>{item}</button>
        ))}
      </div>
      <textarea
        className="studio-input"
        rows={3}
        value={request}
        placeholder={selected ? `Change the selected ${selected} section…` : "Describe the change"}
        onChange={(event) => setRequest(event.target.value)}
      />
      <button type="button" className="studio-btn studio-btn--primary studio-btn--block" onClick={() => apply(request)} disabled={Boolean(generation.progress)}>
        {generation.progress ? <Loader2 size={14} className="studio-spin" /> : <Sparkles size={14} />}
        Apply change
      </button>
      {confirm && (
        <div className="studio-assistant__confirm">
          <p>Generate a new website for this request? This uses AI credits.</p>
          <button type="button" className="studio-btn studio-btn--primary studio-btn--block" onClick={regenerate}>
            Generate · {generation.options?.creditCost ?? 10} credits
          </button>
        </div>
      )}
      {generation.error && <p className="studio-field-error">{generation.error.message}</p>}
    </section>
  );
}
