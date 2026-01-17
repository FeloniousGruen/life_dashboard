"use client";

import { useState, useMemo } from "react";
import { subDays, subMonths, subYears, startOfDay, endOfDay, format, eachDayOfInterval, eachWeekOfInterval, eachMonthOfInterval, parseISO } from "date-fns";
import { TimePeriodSelector } from "./components/time-period-selector";
import { CategoryFilter } from "./components/category-filter";
import { SummaryStats } from "./components/summary-stats";
import { SpendingChart } from "./components/spending-chart";
import { CategoryBreakdown } from "./components/category-breakdown";
import { PaymentHistoryTable } from "./components/payment-history-table";

interface Payment {
  id: string;
  amount: number;
  paidDate: string;
  billId: string;
  billName: string;
  category: string;
}

interface Bill {
  id: string;
  name: string;
  category: string;
  amount: number;
}

interface BudgetClientProps {
  payments: Payment[];
  bills: Bill[];
}

type TimePeriod = "week" | "month" | "year" | "all";

const CATEGORIES = [
  "utilities",
  "subscription",
  "insurance",
  "rent",
  "loan",
  "other",
];

export function BudgetClient({ payments, bills }: BudgetClientProps) {
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("month");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(CATEGORIES);

  // Calculate date range based on time period
  const dateRange = useMemo(() => {
    const now = new Date();
    let start: Date;
    let prevStart: Date;

    switch (timePeriod) {
      case "week":
        start = startOfDay(subDays(now, 7));
        prevStart = startOfDay(subDays(now, 14));
        break;
      case "month":
        start = startOfDay(subMonths(now, 1));
        prevStart = startOfDay(subMonths(now, 2));
        break;
      case "year":
        start = startOfDay(subYears(now, 1));
        prevStart = startOfDay(subYears(now, 2));
        break;
      case "all":
      default:
        // Find earliest payment date or use 1 year ago
        const earliest = payments.length > 0
          ? new Date(Math.min(...payments.map(p => new Date(p.paidDate).getTime())))
          : subYears(now, 1);
        start = startOfDay(earliest);
        prevStart = startOfDay(subYears(earliest, 1));
        break;
    }

    return {
      start,
      end: endOfDay(now),
      prevStart,
      prevEnd: start,
    };
  }, [timePeriod, payments]);

  // Filter payments by date range and categories
  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const date = new Date(payment.paidDate);
      const inDateRange = date >= dateRange.start && date <= dateRange.end;
      const inCategory = selectedCategories.includes(payment.category);
      return inDateRange && inCategory;
    });
  }, [payments, dateRange, selectedCategories]);

  // Get previous period payments for comparison
  const prevPeriodPayments = useMemo(() => {
    return payments.filter((payment) => {
      const date = new Date(payment.paidDate);
      const inDateRange = date >= dateRange.prevStart && date < dateRange.prevEnd;
      const inCategory = selectedCategories.includes(payment.category);
      return inDateRange && inCategory;
    });
  }, [payments, dateRange, selectedCategories]);

  // Calculate totals
  const currentTotal = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
  const prevTotal = prevPeriodPayments.reduce((sum, p) => sum + p.amount, 0);
  const percentChange = prevTotal > 0 ? ((currentTotal - prevTotal) / prevTotal) * 100 : 0;

  // Group payments by date for chart (with category breakdown)
  const chartData = useMemo(() => {
    // Group by date and total
    const groupedTotal: Record<string, number> = {};
    // Group by date and category
    const groupedByCategory: Record<string, Record<string, number>> = {};

    filteredPayments.forEach((payment) => {
      const dateKey = format(new Date(payment.paidDate), "yyyy-MM-dd");
      groupedTotal[dateKey] = (groupedTotal[dateKey] || 0) + payment.amount;

      if (!groupedByCategory[dateKey]) {
        groupedByCategory[dateKey] = {};
      }
      groupedByCategory[dateKey][payment.category] =
        (groupedByCategory[dateKey][payment.category] || 0) + payment.amount;
    });

    // Create data points for each day in the range
    const days = eachDayOfInterval({ start: dateRange.start, end: dateRange.end });
    return days.map((day) => {
      const dateKey = format(day, "yyyy-MM-dd");
      const categoryBreakdown = groupedByCategory[dateKey] || {};

      return {
        date: format(day, "MMM d"),
        fullDate: dateKey,
        amount: groupedTotal[dateKey] || 0,
        utilities: categoryBreakdown.utilities || 0,
        subscription: categoryBreakdown.subscription || 0,
        insurance: categoryBreakdown.insurance || 0,
        rent: categoryBreakdown.rent || 0,
        loan: categoryBreakdown.loan || 0,
        other: categoryBreakdown.other || 0,
      };
    });
  }, [filteredPayments, dateRange]);

  // Group by category for pie chart
  const categoryData = useMemo(() => {
    const grouped: Record<string, number> = {};

    filteredPayments.forEach((payment) => {
      grouped[payment.category] = (grouped[payment.category] || 0) + payment.amount;
    });

    return Object.entries(grouped).map(([category, amount]) => ({
      category,
      amount,
    }));
  }, [filteredPayments]);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center">
        <TimePeriodSelector value={timePeriod} onChange={setTimePeriod} />
        <CategoryFilter
          categories={CATEGORIES}
          selected={selectedCategories}
          onChange={setSelectedCategories}
        />
      </div>

      {/* Summary and Category Breakdown */}
      <div className="grid gap-6 md:grid-cols-2">
        <SummaryStats
          total={currentTotal}
          average={filteredPayments.length > 0 ? currentTotal / filteredPayments.length : 0}
          percentChange={percentChange}
          paymentCount={filteredPayments.length}
        />
        <CategoryBreakdown data={categoryData} />
      </div>

      {/* Spending Chart */}
      <SpendingChart data={chartData} />

      {/* Payment History */}
      <PaymentHistoryTable payments={filteredPayments} />
    </div>
  );
}
