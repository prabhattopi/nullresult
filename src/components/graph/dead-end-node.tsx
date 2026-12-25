"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  AlertTriangle,
  BookOpenCheck,
  EyeOff,
  FlaskConical,
  GitBranch,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { DeadEndFlowNode, DeadEndNodeKind } from "@/lib/graph/build-graph";

const KIND_STYLE: Record<
  DeadEndNodeKind,
  {
    border: string;
    bg: string;
    eyebrow: string;
    badge: string;
    icon: typeof FlaskConical;
  }
> = {
  hypothesis: {
    border: "border-sky-400/50 hover:border-sky-300",
    bg: "bg-[#0c1420]/95",
    eyebrow: "text-sky-300",
    badge: "border-sky-400/30 bg-sky-400/10 text-sky-200",
    icon: FlaskConical,
  },
  failure: {
    border: "border-rose-500/60 hover:border-rose-400",
    bg: "bg-[#1a0d12]/95",
    eyebrow: "text-rose-300",
    badge: "border-rose-500/35 bg-rose-500/15 text-rose-200",
    icon: AlertTriangle,
  },
  confounder: {
    border: "border-amber-400/55 hover:border-amber-300",
    bg: "bg-[#19140a]/95",
    eyebrow: "text-amber-300",
    badge: "border-amber-400/30 bg-amber-400/10 text-amber-200",
    icon: EyeOff,
  },
  paper: {
    border: "border-violet-400/55 hover:border-violet-300",
    bg: "bg-[#130f20]/95",
    eyebrow: "text-violet-300",
    badge: "border-violet-400/35 bg-violet-400/12 text-violet-200",
    icon: BookOpenCheck,
  },
  pivot: {
    border: "border-emerald-400/55 hover:border-emerald-300",
    bg: "bg-[#0a1814]/95",
    eyebrow: "text-emerald-300",
    badge: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
    icon: GitBranch,
  },
};

export function DeadEndNode({ data, selected }: NodeProps<DeadEndFlowNode>) {
  const style = KIND_STYLE[data.kind];
  const Icon = style.icon;

  return (
    <div
      className={cn(
        "w-[270px] rounded-2xl border p-3.5 shadow-xl shadow-black/50 transition-all backdrop-blur",
        style.border,
        style.bg,
        selected && "ring-2 ring-white/50 scale-[1.02]"
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-background !bg-slate-400"
      />

      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider",
            style.eyebrow
          )}
        >
          <Icon className="h-3 w-3 shrink-0" />
          <span className="truncate max-w-[140px]">{data.eyebrow}</span>
        </span>
        {data.badge && (
          <span
            className={cn(
              "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[9px] font-semibold",
              style.badge
            )}
          >
            {data.badge}
          </span>
        )}
      </div>

      <h4 className="mt-2 text-xs font-semibold leading-snug text-foreground">
        {data.title}
      </h4>

      <p className="mt-1.5 line-clamp-3 text-[11px] leading-relaxed text-muted">
        {data.body}
      </p>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-background !bg-slate-400"
      />
    </div>
  );
}
