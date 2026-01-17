import { prisma } from "@/lib/db";
import { QuickStats } from "@/components/dashboard/quick-stats";
import { UpcomingEvents } from "@/components/dashboard/upcoming-events";
import { UpcomingBills } from "@/components/dashboard/upcoming-bills";
import { RemindersWidget } from "@/components/dashboard/reminders-widget";
import { addDays, startOfDay, endOfDay, startOfWeek, endOfWeek } from "date-fns";

async function getDashboardData() {
  const now = new Date();
  const weekStart = startOfWeek(now);
  const weekEnd = endOfWeek(now);
  const sevenDaysFromNow = addDays(now, 7);

  // Get upcoming events (next 7 days)
  const events = await prisma.event.findMany({
    where: {
      startDate: {
        gte: startOfDay(now),
        lte: endOfDay(sevenDaysFromNow),
      },
    },
    orderBy: { startDate: "asc" },
    take: 5,
  });

  // Get all bills for upcoming calculation (include payments for detail dialog)
  const bills = await prisma.bill.findMany({
    include: {
      payments: {
        orderBy: { paidDate: "desc" },
      },
    },
    orderBy: { nextDueDate: "asc" },
  });

  // Get pending reminders
  const reminders = await prisma.reminder.findMany({
    where: {
      completed: false,
      dueDate: {
        lte: endOfDay(sevenDaysFromNow),
      },
    },
    orderBy: { dueDate: "asc" },
    take: 5,
  });

  // Get active goals
  const activeGoals = await prisma.goal.count({
    where: { completed: false },
  });

  // Count events this week
  const eventsThisWeek = await prisma.event.count({
    where: {
      startDate: {
        gte: weekStart,
        lte: weekEnd,
      },
    },
  });

  // Calculate bills due soon (within 7 days) using nextDueDate
  const billsDueSoon = bills.filter((bill) => {
    const nextDue = new Date(bill.nextDueDate);
    const diffTime = nextDue.getTime() - now.getTime();
    const daysUntil = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return daysUntil <= 7;
  }).length;

  // Count pending reminders
  const pendingReminders = await prisma.reminder.count({
    where: { completed: false },
  });

  return {
    events: events.map((e) => ({
      ...e,
      startDate: e.startDate.toISOString(),
      endDate: e.endDate?.toISOString() || null,
    })),
    bills,
    reminders: reminders.map((r) => ({
      ...r,
      dueDate: r.dueDate.toISOString(),
    })),
    stats: {
      eventsThisWeek,
      billsDueSoon,
      pendingReminders,
      activeGoals,
    },
  };
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back. Here&apos;s what&apos;s happening.
        </p>
      </div>

      <QuickStats
        eventsThisWeek={data.stats.eventsThisWeek}
        billsDueSoon={data.stats.billsDueSoon}
        pendingReminders={data.stats.pendingReminders}
        activeGoals={data.stats.activeGoals}
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <UpcomingEvents events={data.events} />
        <UpcomingBills bills={data.bills} />
        <RemindersWidget reminders={data.reminders} />
      </div>
    </div>
  );
}
