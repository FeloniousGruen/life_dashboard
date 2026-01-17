import { prisma } from "@/lib/db";
import { CalendarView } from "./calendar-view";
import { AddEventDialog } from "./add-event-dialog";
import { ImportCalendarDialog } from "./import-calendar-dialog";
import { startOfMonth, endOfMonth, addMonths, subMonths } from "date-fns";

async function getEvents(year: number, month: number) {
  const startDate = startOfMonth(new Date(year, month));
  const endDate = endOfMonth(new Date(year, month));

  const events = await prisma.event.findMany({
    where: {
      startDate: {
        gte: subMonths(startDate, 1),
        lte: addMonths(endDate, 1),
      },
    },
    orderBy: { startDate: "asc" },
  });

  return events.map((e) => ({
    ...e,
    startDate: e.startDate.toISOString(),
    endDate: e.endDate?.toISOString() || null,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  }));
}

export default async function CalendarPage() {
  const now = new Date();
  const events = await getEvents(now.getFullYear(), now.getMonth());

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Calendar</h1>
          <p className="text-muted-foreground">
            View and manage your events and schedule
          </p>
        </div>
        <div className="flex gap-2">
          <ImportCalendarDialog />
          <AddEventDialog />
        </div>
      </div>

      <CalendarView initialEvents={events} />
    </div>
  );
}
