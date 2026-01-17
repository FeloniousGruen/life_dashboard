"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, Layers, BarChart3 } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatCurrency } from "@/lib/utils";

interface ChartDataPoint {
  date: string;
  fullDate: string;
  amount: number;
  // Category breakdown
  utilities?: number;
  subscription?: number;
  insurance?: number;
  rent?: number;
  loan?: number;
  other?: number;
}

interface SpendingChartProps {
  data: ChartDataPoint[];
}

const CATEGORY_COLORS: Record<string, string> = {
  utilities: "#3b82f6",
  subscription: "#a855f7",
  insurance: "#22c55e",
  rent: "#f97316",
  loan: "#ef4444",
  other: "#6b7280",
};

const CATEGORY_LABELS: Record<string, string> = {
  utilities: "Utilities",
  subscription: "Subscriptions",
  insurance: "Insurance",
  rent: "Rent/Mortgage",
  loan: "Loans",
  other: "Other",
};

const CATEGORIES = ["utilities", "subscription", "insurance", "rent", "loan", "other"];

export function SpendingChart({ data }: SpendingChartProps) {
  const [showBreakdown, setShowBreakdown] = useState(false);

  // Filter to show every Nth label to avoid crowding
  const labelInterval = Math.ceil(data.length / 10);

  // Check if we have any category data
  const hasCategories = data.some((d) =>
    CATEGORIES.some((cat) => (d[cat as keyof ChartDataPoint] as number) > 0)
  );

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Spending Over Time
          </CardTitle>
          {hasCategories && (
            <Button
              variant={showBreakdown ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setShowBreakdown(!showBreakdown)}
              className="gap-2"
            >
              {showBreakdown ? (
                <>
                  <BarChart3 className="h-4 w-4" />
                  Total
                </>
              ) : (
                <>
                  <Layers className="h-4 w-4" />
                  By Category
                </>
              )}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {data.length === 0 || data.every((d) => d.amount === 0) ? (
          <div className="h-64 flex items-center justify-center text-muted-foreground">
            No spending data for this period
          </div>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                  {CATEGORIES.map((category) => (
                    <linearGradient key={category} id={`color-${category}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CATEGORY_COLORS[category]} stopOpacity={0.6} />
                      <stop offset="95%" stopColor={CATEGORY_COLORS[category]} stopOpacity={0.1} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  interval={labelInterval}
                  className="text-muted-foreground"
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `$${value}`}
                  className="text-muted-foreground"
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      if (showBreakdown) {
                        const total = payload.reduce((sum, p) => sum + (p.value as number || 0), 0);
                        return (
                          <div className="rounded-lg border bg-background p-3 shadow-sm">
                            <div className="text-xs text-muted-foreground mb-2">{label}</div>
                            {payload.filter(p => (p.value as number) > 0).map((p) => (
                              <div key={p.dataKey as string} className="flex items-center gap-2 text-sm">
                                <div
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: p.color }}
                                />
                                <span className="text-muted-foreground">
                                  {CATEGORY_LABELS[p.dataKey as string] || p.dataKey}:
                                </span>
                                <span className="font-medium">
                                  {formatCurrency(p.value as number)}
                                </span>
                              </div>
                            ))}
                            {total > 0 && (
                              <div className="border-t mt-2 pt-2 text-sm font-bold">
                                Total: {formatCurrency(total)}
                              </div>
                            )}
                          </div>
                        );
                      }
                      return (
                        <div className="rounded-lg border bg-background p-2 shadow-sm">
                          <div className="text-xs text-muted-foreground">{label}</div>
                          <div className="text-sm font-bold">
                            {formatCurrency(payload[0].value as number)}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                {showBreakdown ? (
                  <>
                    {CATEGORIES.map((category) => (
                      <Area
                        key={category}
                        type="monotone"
                        dataKey={category}
                        stackId="1"
                        stroke={CATEGORY_COLORS[category]}
                        strokeWidth={1}
                        fillOpacity={1}
                        fill={`url(#color-${category})`}
                        name={CATEGORY_LABELS[category]}
                      />
                    ))}
                    <Legend
                      formatter={(value) => (
                        <span className="text-xs text-muted-foreground">{value}</span>
                      )}
                    />
                  </>
                ) : (
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorAmount)"
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
