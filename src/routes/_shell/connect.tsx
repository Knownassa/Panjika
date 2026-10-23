import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bell, CalendarPlus, Download, Plug, Upload } from "lucide-react";

import { useApp } from "@/lib/store";
import { download, fromICS, toICS } from "@/lib/ics";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/Screen";

export const Route = createFileRoute("/_shell/connect")({
  component: ConnectPage,
});

function ConnectPage() {
  const events = useApp((s) => s.events);
  const addEvent = useApp((s) => s.addEvent);
  const settings = useApp((s) => s.settings);
  const updateSettings = useApp((s) => s.updateSettings);
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  const exportIcs = () => {
    download("panjika-calendar.ics", toICS(events), "text/calendar");
    setMessage(`Exported ${events.length} ${events.length === 1 ? "event" : "events"}.`);
  };

  const importIcs = async (file: File) => {
    const text = await file.text();
    const parsed = fromICS(text);
    parsed.forEach((e) => addEvent({ ...e, source: "ics" }));
    setMessage(
      parsed.length === 0
        ? "No events found in that file."
        : `Imported ${parsed.length} ${parsed.length === 1 ? "event" : "events"}.`,
    );
  };

  const askNotifications = async () => {
    if (typeof Notification === "undefined") {
      setMessage("This browser does not support notifications.");
      return;
    }
    const permission = await Notification.requestPermission();
    updateSettings({ browserNotifs: permission === "granted" });
    setMessage(
      permission === "granted"
        ? "Notifications enabled — reminders will surface even when Panjika is in the background."
        : "Notifications were not granted. Reminders still appear in the inbox.",
    );
  };

  const notifState = typeof Notification === "undefined" ? "unsupported" : Notification.permission;

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-muted-foreground">
        Panjika works offline. These connections move your own data in and out — nothing is
        uploaded.
      </p>

      <Card className="space-y-3">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
            <CalendarPlus className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium">Calendar file (.ics)</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Export to Apple Calendar, Google Calendar or Outlook, or bring an existing calendar
              in.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" className="rounded-full" onClick={exportIcs}>
            <Download className="size-3.5" /> Export {events.length}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full"
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="size-3.5" /> Import .ics
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".ics,text/calendar"
            className="sr-only"
            aria-label="Import calendar file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importIcs(file);
              e.target.value = "";
            }}
          />
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
            <Bell className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium">Browser notifications</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Status: {notifState}
              {settings.browserNotifs ? " · enabled in Panjika" : ""}. Reminders still land in the
              inbox either way.
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="rounded-full"
          onClick={() => void askNotifications()}
          disabled={notifState === "denied"}
        >
          {notifState === "granted" ? "Re-check permission" : "Allow notifications"}
        </Button>
      </Card>

      <Card className="space-y-2 opacity-70">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
            <Plug className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-medium">Connected apps</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Google Calendar, Notion and Slack are not connected yet. They are planned after the
              assistant can write to your own database.
            </p>
          </div>
        </div>
      </Card>

      {message && (
        <p role="status" className="rounded-xl bg-success-soft px-3 py-2 text-xs text-success">
          {message}
        </p>
      )}
    </div>
  );
}
