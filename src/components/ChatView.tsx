// Conversation surface used by the main assistant and each task thread.
// The assistant is rule-based and local: every write is a proposal the user
// confirms — nothing changes until they tap Apply.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Check, Sparkles, X } from "lucide-react";

import { useApp } from "@/lib/store";
import { interpret } from "@/lib/parser";
import { fmtTime } from "@/lib/dates";
import { describeProposal } from "@/lib/proposals";
import type { Message, Task } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** The assistant's quiet monogram, used wherever it speaks. */
function AssistantMark() {
  return (
    <span
      aria-hidden
      className="mb-5 grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft font-display text-[15px] font-semibold leading-none text-primary"
    >
      a
    </span>
  );
}

function TypingBubble() {
  return (
    <div className="animate-rise flex items-end gap-2">
      <AssistantMark />
      <div
        className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-border bg-card px-4 py-3.5 shadow-soft"
        aria-label="The assistant is writing a reply"
      >
        {[0, 140, 280].map((delay) => (
          <span
            key={delay}
            className="size-1.5 animate-bounce rounded-full bg-muted-foreground/50"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

function ProposalCard({ msg }: { msg: Message }) {
  const applyProposal = useApp((s) => s.applyProposal);
  const addMessage = useApp((s) => s.addMessage);
  const setProposalState = useApp((s) => s.setProposalState);
  // Applying talks to PostgreSQL: the button stays honest about the round-trip
  // and a failure leaves the proposal open instead of pretending it worked.
  const [applying, setApplying] = useState(false);

  if (!msg.proposal) return null;
  const state = msg.proposalState ?? "proposed";

  const apply = async () => {
    if (applying) return;
    setApplying(true);
    try {
      const { ok, summary } = await applyProposal(msg.proposal!);
      if (ok) {
        setProposalState(msg.id, "applied");
      }
      addMessage({ threadId: msg.threadId, role: "assistant", text: summary });
    } finally {
      setApplying(false);
    }
  };
  const dismiss = () => setProposalState(msg.id, "dismissed");

  return (
    <div className="overflow-hidden rounded-2xl border border-primary/25 bg-primary-soft/40">
      <div className="flex items-center gap-1.5 border-b border-primary/15 px-3 py-1.5">
        <Sparkles className="size-3 text-primary" aria-hidden />
        <p className="eyebrow text-primary">Proposed change</p>
      </div>
      <div className="px-3 py-2.5">
        <p className="mb-2 text-sm font-medium">{describeProposal(msg.proposal)}</p>
        {state === "proposed" && (
          <div className="flex gap-2">
            <Button size="sm" onClick={apply} disabled={applying} className="rounded-full">
              <Check className="size-4" /> {applying ? "Applying…" : "Apply"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={dismiss}
              disabled={applying}
              className="rounded-full"
            >
              <X className="size-4" /> Not now
            </Button>
          </div>
        )}
        {state === "applied" && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-success">
            <Check className="size-3.5" /> Applied — you can undo this in History
          </p>
        )}
        {state === "dismissed" && (
          <p className="text-xs text-muted-foreground">
            Dismissed — say the word if you change your mind.
          </p>
        )}
      </div>
    </div>
  );
}

/** Small pill for the suggested next things the user can say. */
function QuickReply({ text, onPick }: { text: string; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      className="rounded-full border border-primary/25 bg-card px-3 py-1.5 text-xs font-medium text-primary shadow-soft transition-colors hover:border-primary/50 hover:bg-primary-soft"
    >
      {text}
    </button>
  );
}

export function ChatView({
  threadId,
  threadTask,
  draft,
}: {
  threadId: string;
  threadTask?: Task;
  draft?: string;
}) {
  // Select the stable array, then filter: returning a fresh array from a
  // selector makes zustand's useSyncExternalStore snapshot unstable and loops.
  const allMessages = useApp((s) => s.messages);
  const messages = useMemo(
    () => allMessages.filter((m) => m.threadId === threadId),
    [allMessages, threadId],
  );
  const addMessage = useApp((s) => s.addMessage);
  const hydrated = useApp((s) => s.hydrated);
  const [input, setInput] = useState(draft ?? "");
  const [thinking, setThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const seeded = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Starter message per thread.
  useEffect(() => {
    if (!hydrated || seeded.current) return;
    seeded.current = true;
    if (messages.length === 0) {
      const s = useApp.getState();
      if (threadTask) {
        addMessage({
          threadId,
          role: "assistant",
          text: `Let's make space for “${threadTask.title}”. I can reserve time on your calendar, move the due date, or split it into smaller blocks.`,
          quickReplies: [
            "Schedule 90 minutes for this tomorrow",
            "Split it into blocks",
            "Move this to next week",
          ],
        });
      } else {
        addMessage({
          threadId: "main",
          role: "assistant",
          text: `Hi${s.settings.name ? ` ${s.settings.name}` : ""}. Tell me what's on your mind — a task, a reminder, or a change of plans. I'll propose the change and wait for your confirmation.`,
          quickReplies: [
            "What's on my schedule?",
            "Add task Review contract by Thursday",
            "Remind me tomorrow at 9am to stretch",
          ],
        });
      }
    }
  }, [hydrated, messages.length, threadId, threadTask, addMessage]);

  useEffect(() => {
    if (draft !== undefined) setInput(draft);
  }, [draft]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, thinking]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const send = (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || thinking) return;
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

    // A short, honest beat so the reply reads as a response rather than a jump-cut.
    setThinking(true);
    timer.current = setTimeout(() => {
      addMessage({
        threadId,
        role: "assistant",
        text: reply.text,
        proposal: reply.proposal,
        proposalState: reply.proposal ? "proposed" : undefined,
        quickReplies: reply.quickReplies,
      });
      setThinking(false);
    }, 420);
  };

  const showExamples = messages.filter((m) => m.role === "user").length === 0;

  return (
    <div className="flex flex-1 flex-col">
      <div
        className="flex-1 space-y-4 pb-4"
        role="log"
        aria-live="polite"
        aria-label="Conversation"
      >
        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="animate-rise flex items-end justify-end">
              <div className="max-w-[85%] text-right">
                <div className="whitespace-pre-line rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-sm leading-relaxed text-primary-foreground shadow-soft">
                  {m.text}
                </div>
                <time className="mt-1 block pr-1 text-[10px] tabular-nums text-muted-foreground">
                  {fmtTime(m.createdAt)}
                </time>
              </div>
            </div>
          ) : (
            <div key={m.id} className="animate-rise flex items-start gap-2">
              <AssistantMark />
              <div className="min-w-0 max-w-[88%] space-y-2">
                <div className="whitespace-pre-line rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-2.5 text-sm leading-relaxed shadow-soft">
                  {m.text}
                </div>
                {m.proposal && <ProposalCard msg={m} />}
                {m.quickReplies && m.quickReplies.length > 0 && m.proposalState !== "applied" && (
                  <div className="flex flex-wrap gap-1.5">
                    {m.quickReplies.map((q) => (
                      <QuickReply key={q} text={q} onPick={() => send(q)} />
                    ))}
                  </div>
                )}
                <time className="block pl-1 text-[10px] tabular-nums text-muted-foreground">
                  {fmtTime(m.createdAt)}
                </time>
              </div>
            </div>
          ),
        )}

        {thinking && <TypingBubble />}

        {showExamples && (
          <div className="space-y-2 pt-2">
            <p className="eyebrow">Try saying</p>
            <div className="flex flex-wrap gap-1.5">
              {[
                "What is on my schedule?",
                "Create a reading habit three evenings a week",
                "Schedule 90 minutes to work on homepage Friday",
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => send(q)}
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground shadow-soft transition-colors hover:bg-accent hover:text-foreground"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Keep the newest message above the sticky composer and tab bar. */}
        <div ref={bottomRef} className="scroll-mb-40" />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="sticky bottom-20 mt-2 flex items-center gap-2 rounded-full border border-border bg-card/95 p-1.5 shadow-float backdrop-blur-md"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tell me what's on your mind…"
          aria-label="Message the assistant"
          autoComplete="off"
          enterKeyHint="send"
          className="border-0 bg-transparent shadow-none focus-visible:ring-0"
        />
        <Button
          type="submit"
          size="icon"
          className="size-9 shrink-0 rounded-full"
          disabled={!input.trim() || thinking}
          aria-label="Send"
        >
          <ArrowUp className="size-4" />
        </Button>
      </form>
    </div>
  );
}
