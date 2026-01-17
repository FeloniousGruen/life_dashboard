"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { scanEmails, disconnectGmail } from "./gmail-actions";
import { DetectedBillsDialog } from "./detected-bills-dialog";
import { Mail, Loader2, Link2Off, RefreshCw, ChevronDown } from "lucide-react";

interface GmailControlsProps {
  connection: {
    email: string;
    lastSyncAt: Date | null;
    isExpired: boolean;
  } | null;
  pendingBillsCount: number;
}

export function GmailControls({ connection, pendingBillsCount }: GmailControlsProps) {
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);

  async function handleScan(daysBack: number) {
    setScanning(true);
    setScanResult(null);

    try {
      const result = await scanEmails({ daysBack });
      if (result.success) {
        const aiNote = result.stats?.ollamaAvailable ? " (AI)" : "";
        setScanResult(`Found ${result.newCount} new bills${aiNote}`);
      } else {
        setScanResult(result.error || "Scan failed");
      }
    } catch (error) {
      setScanResult("Failed to scan emails");
    }

    setScanning(false);

    // Clear result after 5 seconds
    setTimeout(() => setScanResult(null), 5000);
  }

  async function handleDisconnect() {
    if (confirm("Disconnect Gmail? Pending detected bills will be removed.")) {
      await disconnectGmail();
    }
  }

  // Not connected - show connect button
  if (!connection) {
    return (
      <Button variant="outline" asChild>
        <a href="/api/auth/gmail">
          <Mail className="h-4 w-4 mr-2" />
          Connect Gmail
        </a>
      </Button>
    );
  }

  // Connected - show controls
  return (
    <div className="flex items-center gap-2">
      {/* Scan button with dropdown for time range */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" disabled={scanning}>
            {scanning ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Scan Emails
            <ChevronDown className="h-4 w-4 ml-2" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onClick={() => handleScan(7)}>
            Last 7 days
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleScan(30)}>
            Last 30 days
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleScan(90)}>
            Last 90 days
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Result badge */}
      {scanResult && (
        <Badge variant="secondary" className="animate-in fade-in">
          {scanResult}
        </Badge>
      )}

      {/* Review detected bills button */}
      <DetectedBillsDialog pendingCount={pendingBillsCount} />

      {/* Connection status dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm">
            <Mail className="h-4 w-4 mr-1" />
            <span className="text-xs text-muted-foreground truncate max-w-[120px]">
              {connection.email}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <div className="px-2 py-1.5 text-sm">
            <p className="font-medium">{connection.email}</p>
            {connection.lastSyncAt && (
              <p className="text-xs text-muted-foreground">
                Last scan: {new Date(connection.lastSyncAt).toLocaleDateString()}
              </p>
            )}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleDisconnect}
            className="text-red-600"
          >
            <Link2Off className="h-4 w-4 mr-2" />
            Disconnect Gmail
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
