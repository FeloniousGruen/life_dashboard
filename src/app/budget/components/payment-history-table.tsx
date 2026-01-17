"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { History } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";

interface Payment {
  id: string;
  amount: number;
  paidDate: string;
  billId: string;
  billName: string;
  category: string;
}

interface PaymentHistoryTableProps {
  payments: Payment[];
}

const categoryColors: Record<string, string> = {
  utilities: "bg-blue-500",
  subscription: "bg-purple-500",
  insurance: "bg-green-500",
  rent: "bg-orange-500",
  loan: "bg-red-500",
  other: "bg-gray-500",
};

const categoryLabels: Record<string, string> = {
  utilities: "Utilities",
  subscription: "Subscriptions",
  insurance: "Insurance",
  rent: "Rent/Mortgage",
  loan: "Loans",
  other: "Other",
};

export function PaymentHistoryTable({ payments }: PaymentHistoryTableProps) {
  // Sort by date descending
  const sortedPayments = [...payments].sort(
    (a, b) => new Date(b.paidDate).getTime() - new Date(a.paidDate).getTime()
  );

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <History className="h-4 w-4" />
          Payment History
        </CardTitle>
      </CardHeader>
      <CardContent>
        {sortedPayments.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            No payments recorded for this period
          </div>
        ) : (
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-background">
                <tr className="border-b">
                  <th className="text-left py-2 text-sm font-medium text-muted-foreground">
                    Date
                  </th>
                  <th className="text-left py-2 text-sm font-medium text-muted-foreground">
                    Bill
                  </th>
                  <th className="text-left py-2 text-sm font-medium text-muted-foreground">
                    Category
                  </th>
                  <th className="text-right py-2 text-sm font-medium text-muted-foreground">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedPayments.map((payment) => (
                  <tr key={payment.id} className="border-b last:border-0">
                    <td className="py-3 text-sm">
                      {format(new Date(payment.paidDate), "MMM d, yyyy")}
                    </td>
                    <td className="py-3 text-sm font-medium">{payment.billName}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div
                          className={`h-2 w-2 rounded-full ${
                            categoryColors[payment.category] || categoryColors.other
                          }`}
                        />
                        <span className="text-sm text-muted-foreground">
                          {categoryLabels[payment.category] || payment.category}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 text-sm font-medium text-right">
                      {formatCurrency(payment.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
