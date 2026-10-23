// AppShell: the mobile-first frame every screen lives in — sticky header,
// bottom tab bar, inbox sheet, demo banner and global effects (theme, reminders).
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell, BookOpen, CalendarDays, CheckCheck, History, Home, ListTodo, MessageCircle,
  MoreHorizontal, NotebookPen, Plug, Settings, X,
} from "lucide-react";

import { useApp } from "@/lib/store";
import { applyTheme, watchSystemTheme } from "@/lib/theme";
import { startReminderWatcher } from "@/lib/notifications";
import { relDay, fmtTime } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";

const TABS = [
  { to: "/", label: "Today", icon: Home },
  { to: "/assistant", label: "Assistant", icon: MessageCircle },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/tasks", label: "Tasks", icon: ListTodo },
] as const;

const MORE = [
  { to: "/habits", label: "Habits", icon: BookOpen },
  { to: "/notes", label: "Notes", icon: NotebookPen },
  { to: "/history", label: "History", icon: History },
  { to: "/connect", label: "Connect apps", icon: Plug },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

const TITLES: Record<string, string> = {
  "/": "Today",
  "/assistant": "Assistant",
  "/calendar": "Calendar",
  "/tasks": "Tasks",
  "/habits": "Habits",
  "/notes": "Notes",
  "/history": "History",
  "/connect": "Connect apps",
  "/settings": "Settings",
};

function titleFor(path: string) {
  if (path.startsWith("/tasks/")) return "Task";
  return TITLES[path] ?? "AmarCal";
}

function InboxSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const inbox = useApp((s) => s.inbox);
  const markRead = useApp((s) => s.markInboxRead);
  const clear = useApp((s) => s.clearInbox);
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="top" className="max-h-[70vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center justify-between">
            Notifications
            {inbox.length > 0 && (
              <span className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={markRead}><CheckCheck className="size-4" /> Mark read</Button>
                <Button variant="ghost" size="sm" onClick={clear}><X className="size-4" /> Clear</Button>
              </span>
            )}
          </SheetTitle>
        </SheetHeader>
        {inbox.length === 0 ? (
          <p className="px-1 pb-4 text-sm text-muted-foreground">Nothing here. Reminders land in this inbox when their time comes.</p>
        ) : (
          <ul className="space-y-2 pb-4">
            {inbox.map((i) => (
              <li key={i.id} className={`rounded-xl border p-3 ${i.read ? "opacity-60" : "bg-primary-soft/40"}`}>
                <p className="text-sm font-medium">{i.title}</p>
                <p className="text-xs text-muted-foreground">{i.body} · {relDay(i.at)} {fmtTime(i.at)}</p>
              </li>
            ))}
          </ul>
        )}
      </SheetContent>
    </Sheet>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hydrated = useApp((s) => s.hydrated);
  const settings = useApp((s) => s.settings);
  const unread = useApp((s) => s.inbox.filter((i) => !i.read).length);
  const clearDemo = useApp((s) => s.clearDemo);
  const [moreOpen, setMoreOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);

  useEffect(() => startReminderWatcher(), []);
  useEffect(() => applyTheme(settings.theme), [settings.theme]);
  useEffect(() => watchSystemTheme(), []);
  useEffect(() => {
    if (hydrated && !settings.onboarded) void navigate({ to: "/onboarding" });
  }, [hydrated, settings.onboarded, navigate]);

  if (!hydrated)
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="animate-pulse text-center">
          <span className="font-display text-4xl font-semibold text-primary">a</span>
          <p className="eyebrow mt-2">AmarCal</p>
        </div>
      </div>
    );

  const active = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-lg flex-col bg-canvas">
      <header className="sticky top-0 z-20 border-b border-border bg-canvas/85 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-semibold tracking-tight">{titleFor(pathname)}</h1>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" aria-label="Notifications" onClick={() => setInboxOpen(true)} className="relative">
              <Bell className="size-5" />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-destructive" />}
            </Button>
            <Button variant="ghost" size="icon" aria-label="More" onClick={() => setMoreOpen(true)}>
              <MoreHorizontal className="size-5" />
            </Button>
          </div>
        </div>
      </header>

      {settings.demo && (
        <div className="flex items-center justify-between gap-2 bg-demo/10 px-4 py-2 text-sm">
          <span className="text-demo">
            <Badge variant="outline" className="border-demo/40 text-demo">Demo</Badge> You're exploring sample data.
          </span>
          <Button variant="ghost" size="sm" className="text-demo" onClick={clearDemo}>Remove demo</Button>
        </div>
      )}

      <main className="flex-1 px-4 pb-32 pt-4">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto grid max-w-lg grid-cols-5 px-2 pb-safe">
          {TABS.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors ${
                active(t.to) ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <t.icon className="size-5" strokeWidth={active(t.to) ? 2.2 : 1.8} />
              {t.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${
              MORE.some((m) => active(m.to)) ? "text-primary" : "text-muted-foreground"
            }`}
          >
            <MoreHorizontal className="size-5" />
            More
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="pb-safe">
          <SheetHeader>
            <SheetTitle className="font-display">More</SheetTitle>
          </SheetHeader>
          <div className="grid grid-cols-2 gap-2 pb-6">
            {MORE.map((m) => (
              <Link
                key={m.to}
                to={m.to}
                onClick={() => setMoreOpen(false)}
                className={`flex items-center gap-3 rounded-xl border border-border p-3 text-sm font-medium ${
                  active(m.to) ? "bg-primary-soft text-primary" : "hover:bg-accent"
                }`}
              >
                <m.icon className="size-4" /> {m.label}
              </Link>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      <InboxSheet open={inboxOpen} onClose={() => setInboxOpen(false)} />
    </div>
  );
}
