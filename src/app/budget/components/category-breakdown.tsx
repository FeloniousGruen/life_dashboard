"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart as PieChartIcon } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { formatCurrency } from "@/lib/utils";

interface CategoryData {
  category: string;
  amount: number;
}

interface CategoryBreakdownProps {
  data: CategoryData[];
}

const COLORS: Record<string, string> = {
  utilities: "#3b82f6",
  subscription: "#a855f7",
  insurance: "#22c55e",
  rent: "#f97316",
  loan: "#ef4444",
  other: "#6b7280",
};

const categoryLabels: Record<string, string> = {
  utilities: "Utilities",
  subscription: "Subscriptions",
  insurance: "Insurance",
  rent: "Rent/Mortgage",
  loan: "Loans",
  other: "Other",
};

export function CategoryBreakdown({ data }: CategoryBreakdownProps) {
  const formattedData = data.map((item) => ({
    name: categoryLabels[item.category] || item.category,
    value: item.amount,
    category: item.category,
  }));

  const total = data.reduce((sum, item) => sum + item.amount, 0);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <PieChartIcon className="h-4 w-4" />
          By Category
        </CardTitle>
      </CardHeader>
      <CardContent>
        {formattedData.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-muted-foreground">
            No spending data for this period
          </div>
        ) : (
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={formattedData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {formattedData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[entry.category] || COLORS.other}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload;
                      const percentage = ((item.value / total) * 100).toFixed(1);
                      return (
                        <div className="rounded-lg border bg-background p-2 shadow-sm">
                          <div className="text-xs text-muted-foreground">
                            {item.name}
                          </div>
                          <div className="text-sm font-bold">
                            {formatCurrency(item.value)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {percentage}%
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend
                  formatter={(value) => (
                    <span className="text-xs text-muted-foreground">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
