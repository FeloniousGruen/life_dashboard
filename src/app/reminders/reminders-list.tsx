"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, getDaysUntil, isOverdue } from "@/lib/utils";
import { CheckCircle2, Circle, Trash2, RotateCcw } from "lucide-react";
import { toggleReminder, deleteReminder } from "./actions";
import { useTransition } from "react";
import { cn } from "@/lib/utils";

interface Reminder {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  recurring: boolean;
  frequency: string | null;
  category: string;
  completed: boolean;
  priority: string;
}

interface RemindersListProps {
  reminders: Reminder[];
}

const priorityColors: Record<string, string> = {
  low: "bg-gray-500",
  medium: "bg-blue-500",
  high: "bg-red-500",
};

function ReminderItem({ reminder }: { reminder: Reminder }) {
  const [isPending, startTransition] = useTransition();
  const overdue = isOverdue(reminder.dueDate);
  const daysUntil = getDaysUntil(reminder.dueDate);

  const handleToggle = () => {
    startTransition(() => {
      toggleReminder(reminder.id, !reminder.completed);
    });
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this reminder?")) {
      startTransition(() => {
        deleteReminder(reminder.id);
      });
    }
  };

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-lg border p-4 transition-opacity",
        isPending && "opacity-50",
        reminder.completed && "bg-muted/50"
      )}
    >
      <button
        onClick={handleToggle}
        className="mt-0.5 flex-shrink-0"
        disabled={isPending}
      >
        {reminder.completed ? (
          <CheckCircle2 className="h-5 w-5 text-green-500" />
        ) : (
          <Circle className="h-5 w-5 text-muted-foreground hover:text-primary" />
        )}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={cn(
              "font-medium",
              reminder.completed && "line-through text-muted-foreground"
            )}
          >
            {reminder.title}
          </span>
          <div
            className={`h-2 w-2 rounded-full ${
              priorityColors[reminder.priority] || priorityColors.medium
            }`}
          />
          {reminder.recurring && (
            <Badge variant="outline" className="text-xs">
              <RotateCcw className="h-3 w-3 mr-1" />
              {reminder.frequency}
            </Badge>
          )}
        </div>

        {reminder.description && (
          <p className="text-sm text-muted-foreground mt-1">
            {reminder.description}
          </p>
        )}

        <div className="flex items-center gap-2 mt-2">
          <Badge variant="secondary" className="text-xs">
            {reminder.category}
          </Badge>
          <span
            className={cn(
              "text-xs",
              !reminder.completed && overdue && "text-red-500 font-medium",
              !reminder.completed && !overdue && daysUntil <= 3 && "text-yellow-600"
            )}
          >
            {reminder.completed
              ? "Completed"
              : overdue
              ? `Overdue by ${Math.abs(daysUntil)} days`
              : daysUntil === 0
              ? "Due today"
              : `Due ${formatDate(reminder.dueDate)}`}
          </span>
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon"
        onClick={handleDelete}
        disabled={isPending}
        className="flex-shrink-0"
      >
        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
      </Button>
    </div>
  );
}

export function RemindersList({ reminders }: RemindersListProps) {
  const pendingReminders = reminders.filter((r) => !r.completed);
  const completedReminders = reminders.filter((r) => r.completed);

  if (reminders.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <CheckCircle2 className="h-12 w-12 text-green-500 mb-4" />
          <p className="text-muted-foreground mb-2">No reminders yet</p>
          <p className="text-sm text-muted-foreground">
            Add your first reminder to get started
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {pendingReminders.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">
            Pending ({pendingReminders.length})
          </h2>
          {pendingReminders.map((reminder) => (
            <ReminderItem key={reminder.id} reminder={reminder} />
          ))}
        </div>
      )}

      {completedReminders.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-muted-foreground">
            Completed ({completedReminders.length})
          </h2>
          {completedReminders.slice(0, 5).map((reminder) => (
            <ReminderItem key={reminder.id} reminder={reminder} />
          ))}
          {completedReminders.length > 5 && (
            <p className="text-sm text-muted-foreground text-center">
              +{completedReminders.length - 5} more completed
            </p>
          )}
        </div>
      )}
    </div>
  );
}
