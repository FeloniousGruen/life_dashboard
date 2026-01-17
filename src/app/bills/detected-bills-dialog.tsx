"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  getDetectedBills,
  importDetectedBill,
  dismissDetectedBill,
} from "./gmail-actions";
import { Mail, Check, X, AlertCircle, Loader2, Sparkles, FileText } from "lucide-react";

interface DetectedBill {
  id: string;
  emailId: string;
  emailSubject: string;
  emailFrom: string;
  emailDate: Date;
  emailSnippet: string | null;
  billerName: string | null;
  amount: number | null;
  dueDate: Date | null;
  category: string | null;
  confidence: number;
  parseErrors: string | null;
}

interface DetectedBillsDialogProps {
  pendingCount: number;
}

export function DetectedBillsDialog({ pendingCount }: DetectedBillsDialogProps) {
  const [open, setOpen] = useState(false);
  const [bills, setBills] = useState<DetectedBill[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      loadBills();
    }
  }, [open]);

  async function loadBills() {
    setLoading(true);
    const detected = await getDetectedBills();
    setBills(detected);
    setLoading(false);
  }

  // Remove a bill from local state (no reload flash)
  function removeBill(billId: string) {
    setBills((prev) => prev.filter((b) => b.id !== billId));
  }

  if (pendingCount === 0) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="relative">
          <Mail className="h-4 w-4 mr-2" />
          Review Detected Bills
          <Badge className="ml-2 bg-orange-500">{pendingCount}</Badge>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Detected Bills from Email</DialogTitle>
          <DialogDescription>
            Review and import bills detected from your Gmail. You can edit values before importing.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : bills.length === 0 ? (
          <p className="text-center py-8 text-muted-foreground">
            No pending bills to review
          </p>
        ) : (
          <div className="space-y-4">
            {bills.map((bill) => (
              <DetectedBillCard
                key={bill.id}
                bill={bill}
                onImport={() => removeBill(bill.id)}
                onDismiss={() => removeBill(bill.id)}
              />
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface DetectedBillCardProps {
  bill: DetectedBill;
  onImport: () => void;
  onDismiss: () => void;
}

function DetectedBillCard({ bill, onImport, onDismiss }: DetectedBillCardProps) {
  const [editing, setEditing] = useState(false);
  const [importing, setImporting] = useState(false);

  // Editable fields
  const [name, setName] = useState(bill.billerName || "");
  const [amount, setAmount] = useState(bill.amount?.toString() || "");
  const [dueDay, setDueDay] = useState(
    bill.dueDate ? new Date(bill.dueDate).getDate().toString() : ""
  );
  const [category, setCategory] = useState(bill.category || "utilities");

  const confidencePercent = Math.round(bill.confidence * 100);
  const confidenceColor =
    confidencePercent >= 70
      ? "bg-green-500"
      : confidencePercent >= 50
      ? "bg-yellow-500"
      : "bg-orange-500";

  async function handleImport() {
    if (!name || !amount || !dueDay) {
      setEditing(true);
      return;
    }

    setImporting(true);
    try {
      await importDetectedBill(bill.id, {
        name,
        amount: parseFloat(amount),
        dueDay: parseInt(dueDay),
        frequency: "monthly",
        category,
        autopay: false,
        dueDate: bill.dueDate, // Pass the detected due date
      });
      onImport();
    } catch (error) {
      console.error("Failed to import:", error);
    }
    setImporting(false);
  }

  async function handleDismiss() {
    // Remove from UI immediately for smooth UX
    onDismiss();
    // Then persist to server in background
    try {
      await dismissDetectedBill(bill.id);
    } catch (error) {
      console.error("Failed to dismiss:", error);
      // Note: Card is already removed from UI. Could add error handling to restore it if needed.
    }
  }

  return (
    <Card>
      <CardContent className="p-4">
        {/* Header with confidence and AI badge */}
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <Badge className={confidenceColor}>
            {confidencePercent}% confidence
          </Badge>
          {bill.parseErrors && bill.parseErrors.length > 50 ? (
            // LLM reasoning (longer text)
            <Badge variant="outline" className="text-blue-600">
              <Sparkles className="h-3 w-3 mr-1" />
              AI Classified
            </Badge>
          ) : bill.parseErrors ? (
            // Legacy parse errors
            <Badge variant="outline" className="text-orange-600">
              <AlertCircle className="h-3 w-3 mr-1" />
              Partial
            </Badge>
          ) : null}
        </div>

        {/* Email info */}
        <p className="text-sm text-muted-foreground truncate">
          From: {bill.emailFrom}
        </p>
        <p className="text-sm font-medium truncate mb-2">
          {bill.emailSubject}
        </p>

        {/* Bill summary */}
        <div className="flex flex-wrap items-center gap-2 mt-2 mb-3">
          <span className="font-semibold">
            {bill.billerName || "Unknown biller"}
          </span>
          <span className="text-lg font-bold">
            {bill.amount !== null ? `$${bill.amount.toFixed(2)}` : "$???"}
          </span>
          {bill.dueDate && (
            <span className="text-sm text-muted-foreground">
              Due: {new Date(bill.dueDate).toLocaleDateString()}
            </span>
          )}
        </div>

        {/* LLM reasoning or parse errors */}
        {bill.parseErrors && (
          <p className={`text-xs mb-3 ${bill.parseErrors.length > 50 ? 'text-muted-foreground italic' : 'text-orange-600'}`}>
            {bill.parseErrors.length > 50 ? `AI: "${bill.parseErrors}"` : bill.parseErrors}
          </p>
        )}

        {/* Editable fields */}
        {editing && (
          <div className="grid grid-cols-2 gap-2 mb-3">
            <div>
              <label className="text-xs text-muted-foreground">Name</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Biller name"
                className="h-8"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Amount ($)</label>
              <Input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="h-8"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Due Day</label>
              <Input
                type="number"
                min="1"
                max="31"
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                placeholder="15"
                className="h-8"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-8 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="utilities">Utilities</option>
                <option value="communications">Communications</option>
                <option value="insurance">Insurance</option>
                <option value="credit card">Credit Card</option>
                <option value="subscription">Subscription</option>
                <option value="mortgage">Mortgage</option>
                <option value="loan">Loan</option>
                <option value="healthcare">Healthcare</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        )}

        {/* Actions - horizontal row at bottom */}
        <div className="flex items-center gap-2 pt-2 border-t">
          {editing ? (
            <>
              <Button type="button" size="sm" onClick={handleImport} disabled={importing}>
                {importing ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                ) : (
                  <Check className="h-4 w-4 mr-1" />
                )}
                Save
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setEditing(false)}
              >
                Cancel
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                size="sm"
                onClick={handleImport}
                disabled={importing}
              >
                {importing ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                ) : (
                  <Check className="h-4 w-4 mr-1" />
                )}
                Import
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setEditing(true)}
              >
                Edit
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleDismiss}
                className="text-muted-foreground"
              >
                <X className="h-4 w-4 mr-1" />
                Dismiss
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
