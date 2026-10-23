import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Database, Download, RotateCcw, Trash2, User } from "lucide-react";

import { useApp } from "@/lib/store";
import type { AssistMode, Settings as SettingsType } from "@/lib/types";
import { useMotion, MOTION_OPTIONS } from "@/lib/motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, Section, Segmented } from "@/components/Screen";

export const Route = createFileRoute("/_shell/settings")({
  component: SettingsPage,
});

const ROLES: SettingsType["role"][] = [
  "student",
  "designer",
  "developer",
  "freelancer",
  "professional",
  "personal",
];

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const hourLabel = (h: number) => `${h.toString().padStart(2, "0")}:00`;

const MODES: { value: AssistMode; label: string }[] = [
  { value: "quiet", label: "Quiet" },
  { value: "balanced", label: "Balanced" },
  { value: "active", label: "Active" },
];

const THEMES: { value: SettingsType["theme"]; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

function ToggleRow({
  id,
  title,
  description,
  checked,
  onChange,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <label htmlFor={id} className="text-sm font-medium">
          {title}
        </label>
        <p className="mt-0.5 text-[11px] text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} className="mt-0.5 shrink-0" />
    </div>
  );
}

function SettingsPage() {
  const settings = useApp((s) => s.settings);
  const updateSettings = useApp((s) => s.updateSettings);
  const clearDemo = useApp((s) => s.clearDemo);
  const resetAll = useApp((s) => s.resetAll);
  const [confirmReset, setConfirmReset] = useState(false);

  const backup = () => {
    // Read from the store at click time: a selector returning a new object would
    // make the zustand snapshot unstable and re-render forever.
    const s = useApp.getState();
    const data = {
      tasks: s.tasks,
      events: s.events,
      reminders: s.reminders,
      habits: s.habits,
      notes: s.notes,
      activity: s.activity,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "panjika-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <Section title="You">
        <Card className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
              <User className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <Input
                defaultValue={settings.name}
                placeholder="Your name"
                aria-label="Your name"
                onChange={(e) => updateSettings({ name: e.target.value })}
                className="h-9 border-0 bg-transparent px-0 font-display text-lg font-semibold shadow-none focus-visible:ring-0"
              />
              <p className="text-[11px] text-muted-foreground">Used only in the greeting.</p>
            </div>
          </div>
          <label className="block space-y-1">
            <span className="eyebrow">I mostly plan as a</span>
            <select
              value={settings.role}
              onChange={(e) => updateSettings({ role: e.target.value as SettingsType["role"] })}
              className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r[0]!.toUpperCase() + r.slice(1)}
                </option>
              ))}
            </select>
          </label>
        </Card>
      </Section>

      <Section title="Working hours">
        <Card className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="eyebrow">Start</span>
              <select
                value={settings.workStart}
                onChange={(e) => updateSettings({ workStart: Number(e.target.value) })}
                className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {hourLabel(h)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="eyebrow">End</span>
              <select
                value={settings.workEnd}
                onChange={(e) => updateSettings({ workEnd: Number(e.target.value) })}
                className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {hourLabel(h)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block space-y-1">
            <span className="eyebrow">Default reminder lead</span>
            <select
              value={settings.defaultLeadMin}
              onChange={(e) => updateSettings({ defaultLeadMin: Number(e.target.value) })}
              className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
            >
              {[0, 5, 10, 15, 30, 60].map((m) => (
                <option key={m} value={m}>
                  {m === 0 ? "At the time" : `${m} minutes before`}
                </option>
              ))}
            </select>
          </label>
        </Card>
      </Section>

      <Section title="Appearance">
        <Segmented
          value={settings.theme}
          options={THEMES}
          onChange={(theme) => updateSettings({ theme })}
          label="Theme"
        />
        <div className="mt-3">
          <Segmented
            value={settings.motionIntensity}
            options={MOTION_OPTIONS}
            onChange={(motionIntensity) => updateSettings({ motionIntensity })}
            label="Motion intensity"
          />
          <p className="mt-1 text-[11px] text-muted-foreground">
            {
              {
                full: "Effects may run freely.",
                subtle: "Effects stay quiet and brief.",
                off: "Nonessential motion is off.",
              }[settings.motionIntensity]
            }
          </p>
        </div>
      </Section>

      <Section title="Assistant">
        <Card className="space-y-4">
          <div className="space-y-1.5">
            <p className="eyebrow">How forward should it be</p>
            <Segmented
              value={settings.mode}
              options={MODES}
              onChange={(mode) => updateSettings({ mode })}
              label="Assistant mode"
            />
          </div>
          <ToggleRow
            id="use-tasks"
            title="Use my tasks"
            description="Let the assistant read tasks when suggesting a plan."
            checked={settings.aiUseTasks}
            onChange={(aiUseTasks) => updateSettings({ aiUseTasks })}
          />
          <ToggleRow
            id="use-notes"
            title="Use my notes"
            description="Include notes as context. Off by default."
            checked={settings.aiUseNotes}
            onChange={(aiUseNotes) => updateSettings({ aiUseNotes })}
          />
          <ToggleRow
            id="approve-external"
            title="Always approve external changes"
            description="Keep confirmation for anything that touches another service."
            checked={settings.approveExternal}
            onChange={(approveExternal) => updateSettings({ approveExternal })}
          />
        </Card>
      </Section>

      <Section title="Data">
        <Card className="space-y-3">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
              <Database className="size-4" aria-hidden />
            </span>
            <p className="text-[11px] text-muted-foreground">
              Everything lives on this device in IndexedDB. Export a backup before resetting.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="rounded-full" onClick={backup}>
              <Download className="size-3.5" /> Export backup
            </Button>
            {settings.demo && (
              <Button size="sm" variant="outline" className="rounded-full" onClick={clearDemo}>
                <RotateCcw className="size-3.5" /> Remove demo data
              </Button>
            )}
          </div>
          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-destructive/10 p-2">
              <p className="flex-1 text-[11px] text-destructive">
                This clears every task, event and note on this device.
              </p>
              <Button size="sm" variant="destructive" className="rounded-full" onClick={resetAll}>
                Erase everything
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="rounded-full"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full text-destructive"
              onClick={() => setConfirmReset(true)}
            >
              <Trash2 className="size-3.5" /> Reset all data
            </Button>
          )}
        </Card>
      </Section>

      <p className="px-1 pb-2 text-[10px] text-muted-foreground">
        Panjika · local-first · version 0.1.0
      </p>
    </div>
  );
}
