"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, getDaysUntil } from "@/lib/utils";
import { CheckCircle2, Clock, ExternalLink, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { markBillPaid, deleteBill } from "./actions";
import { useTransition, useState } from "react";
import { BillDetailDialog } from "./bill-detail-dialog";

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

function formatFrequency(bill: Bill): string {
  if (bill.frequency === "custom" && bill.frequencyInterval && bill.frequencyUnit) {
    return `Every ${bill.frequencyInterval} ${bill.frequencyUnit}`;
  }
  return bill.frequency;
}

interface BillsListProps {
  bills: Bill[];
}

const categoryColors: Record<string, string> = {
  utilities: "bg-blue-500",
  subscription: "bg-purple-500",
  insurance: "bg-green-500",
  rent: "bg-orange-500",
  loan: "bg-red-500",
  other: "bg-gray-500",
};

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function BillCard({
  bill,
  compact = false,
  onClick
}: {
  bill: Bill;
  compact?: boolean;
  onClick?: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const nextDue = new Date(bill.nextDueDate);
  const daysUntil = getDaysUntil(nextDue);
  const isUrgent = daysUntil <= 3;
  const isDueSoon = daysUntil <= 7;

  const handleMarkPaid = (e: React.MouseEvent) => {
    e.stopPropagation();
    startTransition(() => {
      markBillPaid(bill.id, bill.amount);
    });
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this bill?")) {
      startTransition(() => {
        deleteBill(bill.id);
      });
    }
  };

  const handleExternalLink = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  if (compact) {
    return (
      <div
        className={`flex items-center justify-between p-3 rounded-lg border bg-card cursor-pointer hover:bg-accent/50 transition-colors ${isPending ? "opacity-50" : ""}`}
        onClick={onClick}
      >
        <div className="flex items-center gap-3">
          <div
            className={`h-2 w-2 rounded-full ${
              categoryColors[bill.category] || categoryColors.other
            }`}
          />
          <div>
            <span className="font-medium">{bill.name}</span>
            <span className="text-sm text-muted-foreground ml-2">
              {formatCurrency(bill.amount)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            Due {formatDate(bill.nextDueDate)}
          </span>
          {bill.url && (
            <Button variant="ghost" size="sm" asChild onClick={handleExternalLink}>
              <a href={bill.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3" />
              </a>
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            disabled={isPending}
          >
            <Trash2 className="h-3 w-3 text-destructive" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Card
      className={`cursor-pointer hover:bg-accent/50 transition-colors ${isPending ? "opacity-50" : ""}`}
      onClick={onClick}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg flex items-center gap-2">
              {bill.name}
              {bill.autopay && (
                <Badge variant="outline" className="text-xs">
                  Autopay
                </Badge>
              )}
            </CardTitle>
            <div className="flex items-center gap-2">
              <div
                className={`h-2 w-2 rounded-full ${
                  categoryColors[bill.category] || categoryColors.other
                }`}
              />
              <span className="text-sm text-muted-foreground capitalize">
                {bill.category}
              </span>
              <span className="text-sm text-muted-foreground">
                • {formatFrequency(bill)}
              </span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold">{formatCurrency(bill.amount)}</p>
            <p className="text-sm text-muted-foreground">
              Due {formatDate(bill.nextDueDate)}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span
              className={`text-sm ${
                isUrgent
                  ? "text-red-500 font-medium"
                  : isDueSoon
                  ? "text-yellow-600"
                  : "text-muted-foreground"
              }`}
            >
              {daysUntil === 0
                ? "Due today"
                : daysUntil === 1
                ? "Due tomorrow"
                : daysUntil < 0
                ? `${Math.abs(daysUntil)} days overdue`
                : `Due in ${daysUntil} days`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {bill.url && (
              <Button variant="ghost" size="sm" asChild onClick={handleExternalLink}>
                <a href={bill.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMarkPaid}
              disabled={isPending}
            >
              <CheckCircle2 className="h-4 w-4 mr-1" />
              Mark Paid
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              disabled={isPending}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        </div>
        {bill.notes && (
          <p className="mt-2 text-sm text-muted-foreground">{bill.notes}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function BillsList({ bills }: BillsListProps) {
  const [showPaidBills, setShowPaidBills] = useState(false);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const DAYS_THRESHOLD = 7; // Show bills due within 7 days in the main section

  if (bills.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <p className="text-muted-foreground mb-4">No bills tracked yet</p>
          <p className="text-sm text-muted-foreground">
            Add your first bill to get started
          </p>
        </CardContent>
      </Card>
    );
  }

  // Separate bills into due soon vs not due yet
  const dueSoonBills: Bill[] = [];
  const notDueYetBills: Bill[] = [];

  bills.forEach((bill) => {
    const nextDue = new Date(bill.nextDueDate);
    const daysUntil = getDaysUntil(nextDue);

    if (daysUntil <= DAYS_THRESHOLD) {
      dueSoonBills.push(bill);
    } else {
      notDueYetBills.push(bill);
    }
  });

  // Sort due soon bills by date (most urgent first)
  dueSoonBills.sort((a, b) => {
    return new Date(a.nextDueDate).getTime() - new Date(b.nextDueDate).getTime();
  });

  // Sort not due yet bills by date
  notDueYetBills.sort((a, b) => {
    return new Date(a.nextDueDate).getTime() - new Date(b.nextDueDate).getTime();
  });

  return (
    <>
      <div className="space-y-6">
        {/* Due Soon Section */}
        {dueSoonBills.length > 0 ? (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-500" />
              Due Soon ({dueSoonBills.length})
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              {dueSoonBills.map((bill) => (
                <BillCard
                  key={bill.id}
                  bill={bill}
                  onClick={() => setSelectedBill(bill)}
                />
              ))}
            </div>
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-8">
              <CheckCircle2 className="h-12 w-12 text-green-500 mb-2" />
              <p className="text-muted-foreground">All caught up! No bills due in the next week.</p>
            </CardContent>
          </Card>
        )}

        {/* Not Due Yet Section (collapsible) */}
        {notDueYetBills.length > 0 && (
          <div className="space-y-3">
            <button
              onClick={() => setShowPaidBills(!showPaidBills)}
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              {showPaidBills ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
              <span className="text-sm font-medium">
                Upcoming Bills ({notDueYetBills.length})
              </span>
            </button>

            {showPaidBills && (
              <div className="space-y-2">
                {notDueYetBills.map((bill) => (
                  <BillCard
                    key={bill.id}
                    bill={bill}
                    compact
                    onClick={() => setSelectedBill(bill)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <BillDetailDialog
        bill={selectedBill}
        isOpen={selectedBill !== null}
        onClose={() => setSelectedBill(null)}
      />
    </>
  );
}
