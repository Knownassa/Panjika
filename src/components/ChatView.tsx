// Conversation surface used by the main assistant and each task thread.
// The assistant is rule-based and local: every write is a proposal the user
// confirms — nothing changes until they tap Apply.
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, X } from "lucide-react";

import { useApp } from "@/lib/store";
import { interpret } from "@/lib/parser";
import type { Message } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function ProposalCard({ msg }: { msg: Message }) {
  const applyProposal = useApp((s) => s.applyProposal);
  const addMessage = useApp((s) => s.addMessage);
  const setProposalState = useApp((s) => s.setProposalState);

  if (!msg.proposal) return null;
  const state = msg.proposalState ?? "proposed";

  const apply = () => {
    const result = applyProposal(msg.proposal!);
    setProposalState(msg.id, "applied");
    addMessage({ threadId: msg.threadId, role: "assistant", text: result });
  };
  const dismiss = () => setProposalState(msg.id, "dismissed");

  return (
    <div className="mt-2 rounded-xl border border-primary/25 bg-primary-soft/50 p-3">
      <p className="eyebrow mb-1.5 text-primary">Proposed change</p>
      {state === "proposed" && (
        <div className="flex gap-2">
          <Button size="sm" onClick={apply}><Check className="size-4" /> Apply</Button>
          <Button size="sm" variant="ghost" onClick={dismiss}><X className="size-4" /> Not now</Button>
        </div>
      )}
      {state === "applied" && <p className="text-xs font-medium text-success">✓ Applied — you can undo this in History</p>}
      {state === "dismissed" && <p className="text-xs text-muted-foreground">Dismissed — say the word if you change your mind.</p>}
    </div>
  );
}

export function ChatView({ threadId, threadTask, draft }: { threadId: string; threadTask?: Message extends never ? never : import("@/lib/types").Task; draft?: string }) {
  const messages = useApp((s) => s.messages.filter((m) => m.threadId === threadId));
  const addMessage = useApp((s) => s.addMessage);
  const hydrated = useApp((s) => s.hydrated);
  const [input, setInput] = useState(draft ?? "");
  const bottomRef = useRef<HTMLDivElement>(null);
  const seeded = useRef(false);

  // Starter message per thread.
  useEffect(() => {
    if (!hydrated || seeded.current) return;
    seeded.current = true;
    if (messages.length === 0) {
      const s = useApp.getState();
      if (threadTask) {
        addMessage({
          threadId, role: "assistant",
          text: `Let's make space for “${threadTask.title}”. I can reserve time on your calendar, move the due date, or split it into smaller blocks.`,
          quickReplies: ["Schedule 90 minutes for this tomorrow", "Split it into blocks", "Move this to next week"],
        });
      } else {
        addMessage({
          threadId: "main", role: "assistant",
          text: `Hi${s.settings.name ? ` ${s.settings.name}` : ""}. Tell me what's on your mind — a task, a reminder, or a change of plans. I'll propose the change and wait for your confirmation.`,
          quickReplies: ["What's on my schedule?", "Add task Review contract by Thursday", "Remind me tomorrow at 9am to stretch"],
        });
      }
    }
  }, [hydrated, messages.length, threadId, threadTask, addMessage]);

  useEffect(() => {
    if (draft !== undefined) setInput(draft);
  }, [draft]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const send = (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text) return;
    setInput("");
    const s = useApp.getState();
    addMessage({ threadId, role: "user", text });
    const reply = interpret(text, {
      now: new Date(),
      tasks: s.tasks,
      events: s.events,
      workStart: s.settings.workStart,
      workEnd: s.settings.workEnd,
      defaultLeadMin: s.settings.defaultLeadMin,
      threadTask,
    });
    addMessage({
      threadId, role: "assistant", text: reply.text,
      proposal: reply.proposal, proposalState: reply.proposal ? "proposed" : undefined,
      quickReplies: reply.quickReplies,
    });
  };

  const showExamples = threadId === "main" && messages.filter((m) => m.role === "user").length === 0;

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1 space-y-3 pb-4">
        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="animate-rise flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-foreground">{m.text}</div>
            </div>
          ) : (
            <div key={m.id} className="animate-rise max-w-[92%]">
              <div className="whitespace-pre-line rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-2.5 text-sm shadow-soft">{m.text}</div>
              {m.proposal && <ProposalCard msg={m} />}
              {m.quickReplies && m.quickReplies.length > 0 && m.proposalState !== "applied" && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.quickReplies.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => send(q)}
                      className="rounded-full border border-primary/30 bg-primary-soft/40 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary-soft"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ),
        )}
        {showExamples && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {["What is on my schedule?", "Create a reading habit three evenings a week", "Schedule 90 minutes to work on homepage Friday"].map((q) => (
              <button key={q} type="button" onClick={() => send(q)} className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent">
                {q}
              </button>
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); send(); }}
        className="sticky bottom-20 flex items-center gap-2 rounded-full border border-border bg-card p-1.5 shadow-float"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tell me what's on your mind…"
          aria-label="Message the assistant"
          className="border-0 bg-transparent shadow-none focus-visible:ring-0"
        />
        <Button type="submit" size="icon" className="size-9 shrink-0 rounded-full" disabled={!input.trim()} aria-label="Send">
          <ArrowUp className="size-4" />
        </Button>
      </form>
    </div>
  );
}
