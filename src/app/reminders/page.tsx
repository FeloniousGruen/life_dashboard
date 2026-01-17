import { prisma } from "@/lib/db";
import { RemindersList } from "./reminders-list";
import { AddReminderDialog } from "./add-reminder-dialog";

async function getReminders() {
  const reminders = await prisma.reminder.findMany({
    orderBy: [{ completed: "asc" }, { dueDate: "asc" }],
  });
  return reminders.map((r) => ({
    ...r,
    dueDate: r.dueDate.toISOString(),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));
}

export default async function RemindersPage() {
  const reminders = await getReminders();

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reminders</h1>
          <p className="text-muted-foreground">
            Keep track of important tasks and deadlines
          </p>
        </div>
        <AddReminderDialog />
      </div>

      <RemindersList reminders={reminders} />
    </div>
  );
}
