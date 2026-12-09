import { CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { ChecklistTaskDef } from "@/lib/coordinator-trip-execution-mock";

interface ChecklistItemProps {
  task: ChecklistTaskDef;
  completed: boolean;
  onComplete: (taskId: ChecklistTaskDef["id"]) => void;
}

/** Phase 5 (Field Ops redesign): mint for a completed task, orange for a
 *  pending one — the explicit completion-color mapping the redesign brief
 *  calls for. A completed task still renders with no interactive control
 *  at all — there is no toggle, checkbox, or "undo" anywhere in this
 *  component, so a completed task cannot be reset through this UI
 *  (lib/coordinator-trip-execution-mock.ts's completeChecklistTask also
 *  refuses to un-complete one, as a second layer of defense). */
export function ChecklistItem({ task, completed, onComplete }: ChecklistItemProps) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 rounded-xl border p-4",
        completed ? "border-mint/40 bg-mint/10" : "border-orange/20 bg-orange/[0.04]"
      )}
    >
      <div className="flex items-start gap-3">
        {completed ? (
          <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-navy" />
        ) : (
          <Circle size={20} className="mt-0.5 shrink-0 text-orange" />
        )}
        <div>
          <p className="font-body text-sm font-semibold text-navy">{task.title}</p>
          <p className="mt-0.5 font-body text-xs text-text-grey">{task.description}</p>
        </div>
      </div>
      {completed ? (
        <span className="shrink-0 rounded-full bg-mint/40 px-2.5 py-1 font-body text-xs font-semibold text-navy">Completed</span>
      ) : (
        <Button type="button" variant="accent" size="sm" className="shrink-0" onClick={() => onComplete(task.id)}>
          Mark as Completed
        </Button>
      )}
    </div>
  );
}
