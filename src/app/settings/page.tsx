import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings, Calendar, Bell, Database } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Configure your dashboard preferences
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Calendar Integrations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Connect your external calendars to sync events
            </p>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>Google Calendar - Coming soon</p>
              <p>Outlook/Microsoft 365 - Coming soon</p>
              <p>Apple Calendar (iCal) - Coming soon</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Configure how you receive reminders
            </p>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>Email notifications - Coming soon</p>
              <p>Browser push notifications - Coming soon</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Data & Sync
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Manage your data and cloud sync settings
            </p>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>Cloud sync (Supabase) - Coming soon</p>
              <p>Export data - Coming soon</p>
              <p>Import data - Coming soon</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              General
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              General application settings
            </p>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>Dark mode - Coming soon</p>
              <p>Date format preferences - Coming soon</p>
              <p>Currency settings - Coming soon</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
