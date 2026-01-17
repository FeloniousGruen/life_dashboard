"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Receipt } from "lucide-react";
import { formatCurrency, getDaysUntil } from "@/lib/utils";
import { BillDetailDialog } from "@/app/bills/bill-detail-dialog";

interface Payment {
  id: string;
  paidDate: Date;
  amount: number;
}

interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDay: number;
  frequency: string;
  frequencyInterval: number | null;
  frequencyUnit: string | null;
  category: string;
  autopay: boolean;
  notes: string | null;
  url: string | null;
  nextDueDate: Date;
  payments: Payment[];
}

interface UpcomingBillsProps {
  bills: Bill[];
}

export function UpcomingBills({ bills }: UpcomingBillsProps) {
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);

  // Sort bills by nextDueDate
  const sortedBills = [...bills].sort(
    (a, b) => new Date(a.nextDueDate).getTime() - new Date(b.nextDueDate).getTime()
  );

  // Only show bills due within 7 days
  const upcomingBills = sortedBills.filter((bill) => {
    const daysUntil = getDaysUntil(new Date(bill.nextDueDate));
    return daysUntil <= 7;
  });

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base font-medium">Upcoming Bills</CardTitle>
          <Receipt className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {upcomingBills.length === 0 ? (
            <p className="text-sm text-muted-foreground">No bills due soon</p>
          ) : (
            <div className="space-y-3">
              {upcomingBills.slice(0, 5).map((bill) => {
                const daysUntil = getDaysUntil(new Date(bill.nextDueDate));
                const isUrgent = daysUntil <= 3;
                const isDueSoon = daysUntil <= 7;

                return (
                  <div
                    key={bill.id}
                    className="flex items-center justify-between rounded-lg border p-3 cursor-pointer hover:bg-accent/50 transition-colors"
                    onClick={() => setSelectedBill(bill)}
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {bill.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {daysUntil === 0
                          ? "Due today"
                          : daysUntil === 1
                          ? "Due tomorrow"
                          : `Due in ${daysUntil} days`}
                        {bill.autopay && " (autopay)"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">
                        {formatCurrency(bill.amount)}
                      </span>
                      {isUrgent && <Badge variant="destructive">Urgent</Badge>}
                      {!isUrgent && isDueSoon && (
                        <Badge variant="secondary">Soon</Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <BillDetailDialog
        bill={selectedBill}
        isOpen={selectedBill !== null}
        onClose={() => setSelectedBill(null)}
      />
    </>
  );
}
