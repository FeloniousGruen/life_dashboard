"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, getDaysUntil, isOverdue } from "@/lib/utils";
import { CheckCircle2, Circle, Trash2, Calculator } from "lucide-react";
import { toggleTaxDeadline, deleteTaxDeadline } from "./actions";
import { useTransition } from "react";
import { cn } from "@/lib/utils";

interface TaxDeadline {
  id: string;
  name: string;
  date: string;
  description: string | null;
  recurring: boolean;
  completed: boolean;
  year: number;
}

interface TaxDeadlinesListProps {
  deadlines: TaxDeadline[];
}

function TaxDeadlineItem({ deadline }: { deadline: TaxDeadline }) {
  const [isPending, startTransition] = useTransition();
  const overdue = isOverdue(deadline.date);
  const daysUntil = getDaysUntil(deadline.date);

  const handleToggle = () => {
    startTransition(() => {
      toggleTaxDeadline(deadline.id, !deadline.completed);
    });
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this tax deadline?")) {
      startTransition(() => {
        deleteTaxDeadline(deadline.id);
      });
    }
  };

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-lg border p-4 transition-opacity",
        isPending && "opacity-50",
        deadline.completed && "bg-muted/50"
      )}
    >
      <button
        onClick={handleToggle}
        className="mt-0.5 flex-shrink-0"
        disabled={isPending}
      >
        {deadline.completed ? (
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
              deadline.completed && "line-through text-muted-foreground"
            )}
          >
            {deadline.name}
          </span>
          <Badge variant="outline">{deadline.year}</Badge>
        </div>

        {deadline.description && (
          <p className="text-sm text-muted-foreground mt-1">
            {deadline.description}
          </p>
        )}

        <div className="flex items-center gap-2 mt-2">
          <span
            className={cn(
              "text-sm",
              !deadline.completed && overdue && "text-red-500 font-medium",
              !deadline.completed && !overdue && daysUntil <= 14 && "text-yellow-600"
            )}
          >
            {deadline.completed
              ? "Completed"
              : overdue
              ? `Overdue by ${Math.abs(daysUntil)} days`
              : daysUntil === 0
              ? "Due today"
              : `Due ${formatDate(deadline.date)} (${daysUntil} days)`}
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

export function TaxDeadlinesList({ deadlines }: TaxDeadlinesListProps) {
  const pendingDeadlines = deadlines.filter((d) => !d.completed);
  const completedDeadlines = deadlines.filter((d) => d.completed);

  if (deadlines.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Calculator className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-2">No tax deadlines tracked</p>
          <p className="text-sm text-muted-foreground">
            Click &quot;Add US Tax Deadlines&quot; to get started with common dates
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {pendingDeadlines.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">
            Upcoming ({pendingDeadlines.length})
          </h2>
          {pendingDeadlines.map((deadline) => (
            <TaxDeadlineItem key={deadline.id} deadline={deadline} />
          ))}
        </div>
      )}

      {completedDeadlines.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-muted-foreground">
            Completed ({completedDeadlines.length})
          </h2>
          {completedDeadlines.map((deadline) => (
            <TaxDeadlineItem key={deadline.id} deadline={deadline} />
          ))}
        </div>
      )}
    </div>
  );
}
