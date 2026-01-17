"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Upload, Link, FileText, X } from "lucide-react";
import { importFromICS, importFromURL } from "./actions";

type ImportSource = "ics" | "google" | "microsoft" | null;

export function ImportCalendarDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [importSource, setImportSource] = useState<ImportSource>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setSuccess(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      startTransition(async () => {
        try {
          const result = await importFromICS(content);
          if (result.success) {
            setSuccess(`Successfully imported ${result.count} events`);
            setTimeout(() => {
              setIsOpen(false);
              setImportSource(null);
              setSuccess(null);
            }, 2000);
          } else {
            setError(result.error || "Failed to import events");
          }
        } catch (err) {
          setError("Failed to parse ICS file");
        }
      });
    };
    reader.readAsText(file);
  };

  const handleURLImport = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const url = formData.get("url") as string;

    if (!url) return;

    setError(null);
    setSuccess(null);

    startTransition(async () => {
      try {
        const result = await importFromURL(url, importSource as "google" | "microsoft");
        if (result.success) {
          setSuccess(`Successfully imported ${result.count} events`);
          setTimeout(() => {
            setIsOpen(false);
            setImportSource(null);
            setSuccess(null);
          }, 2000);
        } else {
          setError(result.error || "Failed to import events");
        }
      } catch (err) {
        setError("Failed to fetch calendar");
      }
    });
  };

  const handleClose = () => {
    setIsOpen(false);
    setImportSource(null);
    setError(null);
    setSuccess(null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogTrigger asChild>
        <Button variant="outline" onClick={() => setIsOpen(true)}>
          <Upload className="h-4 w-4 mr-2" />
          Import
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Import Calendar</DialogTitle>
        </DialogHeader>

        {!importSource ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Choose how you want to import your calendar events:
            </p>

            <button
              onClick={() => setImportSource("ics")}
              className="w-full flex items-center gap-3 p-4 rounded-lg border hover:bg-accent transition-colors text-left"
            >
              <FileText className="h-5 w-5 text-blue-500" />
              <div>
                <div className="font-medium">ICS File</div>
                <div className="text-sm text-muted-foreground">
                  Upload an .ics file from any calendar app
                </div>
              </div>
            </button>

            <button
              onClick={() => setImportSource("google")}
              className="w-full flex items-center gap-3 p-4 rounded-lg border hover:bg-accent transition-colors text-left"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <div>
                <div className="font-medium">Google Calendar</div>
                <div className="text-sm text-muted-foreground">
                  Import from a public Google Calendar URL
                </div>
              </div>
            </button>

            <button
              onClick={() => setImportSource("microsoft")}
              className="w-full flex items-center gap-3 p-4 rounded-lg border hover:bg-accent transition-colors text-left"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path fill="#F25022" d="M1 1h10v10H1z"/>
                <path fill="#00A4EF" d="M1 13h10v10H1z"/>
                <path fill="#7FBA00" d="M13 1h10v10H13z"/>
                <path fill="#FFB900" d="M13 13h10v10H13z"/>
              </svg>
              <div>
                <div className="font-medium">Microsoft / Outlook</div>
                <div className="text-sm text-muted-foreground">
                  Import from an Outlook calendar URL
                </div>
              </div>
            </button>
          </div>
        ) : importSource === "ics" ? (
          <div className="space-y-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setImportSource(null)}
              className="mb-2"
            >
              <X className="h-4 w-4 mr-1" /> Back
            </Button>

            <div className="space-y-2">
              <label className="text-sm font-medium">Upload ICS File</label>
              <Input
                type="file"
                accept=".ics,.ical"
                onChange={handleFileUpload}
                disabled={isPending}
              />
              <p className="text-xs text-muted-foreground">
                Export your calendar from Google, Apple, or Outlook and upload the .ics file
              </p>
            </div>

            {isPending && (
              <p className="text-sm text-muted-foreground">Importing events...</p>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
            {success && <p className="text-sm text-green-600">{success}</p>}
          </div>
        ) : (
          <div className="space-y-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setImportSource(null)}
              className="mb-2"
            >
              <X className="h-4 w-4 mr-1" /> Back
            </Button>

            <form onSubmit={handleURLImport} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {importSource === "google" ? "Google Calendar" : "Outlook"} URL
                </label>
                <Input
                  name="url"
                  type="url"
                  placeholder={
                    importSource === "google"
                      ? "https://calendar.google.com/calendar/ical/..."
                      : "https://outlook.live.com/owa/calendar/..."
                  }
                  required
                  disabled={isPending}
                />
                <div className="text-xs text-muted-foreground space-y-1">
                  {importSource === "google" ? (
                    <>
                      <p><strong>To get your Google Calendar URL:</strong></p>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>Open Google Calendar settings</li>
                        <li>Click on your calendar under "Settings for my calendars"</li>
                        <li>Scroll to "Integrate calendar"</li>
                        <li>Copy the "Public address in iCal format" or "Secret address in iCal format"</li>
                      </ol>
                    </>
                  ) : (
                    <>
                      <p><strong>To get your Outlook Calendar URL:</strong></p>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>Open Outlook Calendar settings</li>
                        <li>Go to "Shared calendars"</li>
                        <li>Under "Publish a calendar", select your calendar</li>
                        <li>Click "Publish" and copy the ICS link</li>
                      </ol>
                    </>
                  )}
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending ? "Importing..." : "Import Calendar"}
              </Button>
            </form>

            {error && <p className="text-sm text-destructive">{error}</p>}
            {success && <p className="text-sm text-green-600">{success}</p>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
