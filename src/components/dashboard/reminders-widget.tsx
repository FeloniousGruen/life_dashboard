"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, CheckCircle2 } from "lucide-react";
import { formatDate, getDaysUntil, isOverdue } from "@/lib/utils";

interface Reminder {
  id: string;
  title: string;
  dueDate: string;
  category: string;
  priority: string;
  completed: boolean;
}

interface RemindersWidgetProps {
  reminders: Reminder[];
}

export function RemindersWidget({ reminders }: RemindersWidgetProps) {
  const activeReminders = reminders.filter((r) => !r.completed);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-base font-medium">Reminders</CardTitle>
        <Bell className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {activeReminders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-4 text-center">
            <CheckCircle2 className="h-8 w-8 text-green-500 mb-2" />
            <p className="text-sm text-muted-foreground">All caught up!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeReminders.slice(0, 5).map((reminder) => {
              const overdue = isOverdue(reminder.dueDate);
              const daysUntil = getDaysUntil(reminder.dueDate);

              return (
                <div
                  key={reminder.id}
                  className="flex items-start justify-between rounded-lg border p-3"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {reminder.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {overdue
                        ? `Overdue by ${Math.abs(daysUntil)} days`
                        : daysUntil === 0
                        ? "Due today"
                        : `Due in ${daysUntil} days`}
                    </p>
                  </div>
                  <Badge
                    variant={
                      overdue
                        ? "destructive"
                        : reminder.priority === "high"
                        ? "warning"
                        : "secondary"
                    }
                  >
                    {reminder.category}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
