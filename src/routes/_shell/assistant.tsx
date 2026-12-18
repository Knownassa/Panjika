import { createFileRoute } from "@tanstack/react-router";

import { ChatView } from "@/components/ChatView";

export const Route = createFileRoute("/_shell/assistant")({
  component: AssistantPage,
});

function AssistantPage() {
  return (
    <div className="flex min-h-[calc(100dvh-13rem)] flex-col">
      <p className="eyebrow mb-3 flex items-center gap-1.5">
        <span className="size-1.5 rounded-full bg-success" aria-hidden />
        Local &amp; private · nothing leaves this device
      </p>
      <ChatView threadId="main" />
    </div>
  );
}
