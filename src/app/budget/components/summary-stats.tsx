"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, TrendingUp, TrendingDown, Calculator } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface SummaryStatsProps {
  total: number;
  average: number;
  percentChange: number;
  paymentCount: number;
}

export function SummaryStats({ total, average, percentChange, paymentCount }: SummaryStatsProps) {
  const isIncrease = percentChange > 0;
  const isDecrease = percentChange < 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <Calculator className="h-4 w-4" />
          Summary
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Total Spent</p>
            <p className="text-2xl font-bold">{formatCurrency(total)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Average Payment</p>
            <p className="text-2xl font-bold">{formatCurrency(average)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">vs Previous Period</p>
            <div className="flex items-center gap-1">
              {isIncrease && <TrendingUp className="h-4 w-4 text-red-500" />}
              {isDecrease && <TrendingDown className="h-4 w-4 text-green-500" />}
              <span
                className={`text-lg font-semibold ${
                  isIncrease ? "text-red-500" : isDecrease ? "text-green-500" : "text-muted-foreground"
                }`}
              >
                {isIncrease ? "+" : ""}
                {percentChange.toFixed(1)}%
              </span>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Payments</p>
            <p className="text-2xl font-bold">{paymentCount}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
