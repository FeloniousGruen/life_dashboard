"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Receipt, Bell, Target } from "lucide-react";

interface QuickStatsProps {
  eventsThisWeek: number;
  billsDueSoon: number;
  pendingReminders: number;
  activeGoals: number;
}

export function QuickStats({
  eventsThisWeek,
  billsDueSoon,
  pendingReminders,
  activeGoals,
}: QuickStatsProps) {
  const stats = [
    {
      title: "Events This Week",
      value: eventsThisWeek,
      icon: Calendar,
      color: "text-blue-500",
    },
    {
      title: "Bills Due Soon",
      value: billsDueSoon,
      icon: Receipt,
      color: "text-orange-500",
    },
    {
      title: "Pending Reminders",
      value: pendingReminders,
      icon: Bell,
      color: "text-purple-500",
    },
    {
      title: "Active Goals",
      value: activeGoals,
      icon: Target,
      color: "text-green-500",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
            <stat.icon className={`h-4 w-4 ${stat.color}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
