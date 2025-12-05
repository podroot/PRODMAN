// src/components/TaskDetailsPanel.tsx
import React from "react";
import { CheckCircle, Circle } from "lucide-react";

type Stage = {
  key: string;
  label: string;
  completed: boolean;
  completed_at?: string | null;
  assignee?: string | null;
};

const circleSize = "w-10 h-10";

export default function TaskDetailsPanel({ task }: { task: any }) {
  // Build stages in D → M → T order. Adjust field names if your DB differs.
  const stages: Stage[] =
    task?.stages ??
    [
      {
        key: "d",
        label: "D",
        completed: Boolean(task?.d_complete),
        completed_at: task?.d_date ?? null,
        assignee: task?.d_assignee ?? task?.assignee ?? null,
      },
      {
        key: "m",
        label: "M",
        completed: Boolean(task?.m_complete),
        completed_at: task?.m_date ?? null,
        assignee: task?.m_assignee ?? task?.assignee ?? null,
      },
      {
        key: "t",
        label: "T",
        completed: Boolean(task?.t_complete),
        completed_at: task?.t_date ?? null,
        assignee: task?.t_assignee ?? task?.assignee ?? null,
      },
    ];

  // percent fill for the connecting line between circles: each segment is either full (100%) if next stage completed else 0
  return (
    <aside className="mt-6 p-4 bg-card border rounded-lg shadow-sm">
      <h3 className="text-lg font-semibold mb-2">Part Summary</h3>
      <p className="text-sm text-muted-foreground mb-4">{task?.description ?? "No description"}</p>

      <div className="w-full">
        {/* Horizontal timeline container */}
        <div className="relative w-full flex items-center justify-between px-4 py-6">
          {/* The connecting line behind everything */}
          <div className="absolute left-8 right-8 top-1/2 transform -translate-y-1/2 h-1 bg-muted rounded-full" />

          {/* The fill line (animated) sits on top of background line; we use segments between circles */}
          <div className="absolute left-8 right-8 top-1/2 transform -translate-y-1/2 h-1 pointer-events-none">
            <div className="flex h-full">
              {stages.map((s, idx) => {
                // For rendering segment fill, we render a segment that ends at circle; the final circle's segment is zero width.
                const isLast = idx === stages.length - 1;
                const fill = s.completed ? "100%" : "0%";
                // For left-to-right progressive fill across segments we use simple fill per segment.
                return (
                  <div
                    key={s.key}
                    className="h-full"
                    style={{
                      width: isLast ? `${100 / stages.length}%` : `${100 / stages.length}%`,
                    }}
                  >
                    {/* segment fill */}
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: s.completed ? "100%" : "0%",
                        background: "linear-gradient(90deg,var(--tw-color-primary, #06b6d4), rgba(59,130,246,0.9))",
                        height: "100%",
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Circles */}
          {stages.map((s, idx) => (
            <div key={s.key} className="flex flex-col items-center z-10 w-1/3">
              <div className="flex items-center justify-center">
                <div
                  className={`flex items-center justify-center rounded-full border ${
                    s.completed ? "bg-primary/20 border-primary" : "bg-background border-muted"
                  } ${circleSize}`}
                >
                  {s.completed ? (
                    <CheckCircle className="h-6 w-6 text-primary" />
                  ) : (
                    <Circle className="h-6 w-6 text-muted-foreground" />
                  )}
                </div>
              </div>

              <div className="mt-2 text-sm font-medium">{s.label}</div>

              <div className="mt-1 text-xs text-muted-foreground">
                {s.completed_at ? new Date(s.completed_at).toLocaleDateString() : "Not completed"}
              </div>

              <div className="mt-1 text-xs text-muted-foreground">
                {s.assignee ? `Assignee: ${s.assignee}` : "Assignee: Unassigned"}
              </div>
            </div>
          ))}
        </div>

        {/* stage by stage explanation below */}
        <div className="mt-6 grid grid-cols-3 gap-4">
          {stages.map((s) => (
            <div key={s.key} className="p-3 border rounded-md bg-background">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold">{s.label} Stage</div>
                <div className="text-xs text-muted-foreground">
                  {s.completed ? "Completed" : "Pending"}
                </div>
              </div>

              <div className="mt-2 text-xs text-muted-foreground">
                {s.completed_at ? new Date(s.completed_at).toLocaleString() : "—"}
              </div>

              <div className="mt-2 text-xs">Assignee: {s.assignee ?? "Unassigned"}</div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
