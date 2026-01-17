"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  startOfYear,
  endOfYear,
  startOfDay,
  endOfDay,
  eachDayOfInterval,
  eachMonthOfInterval,
  eachHourOfInterval,
  format,
  isSameMonth,
  isSameDay,
  isSameYear,
  isToday,
  parseISO,
  addDays,
  addMonths,
  addYears,
  subDays,
  subMonths,
  subYears,
  setHours,
} from "date-fns";
import { cn } from "@/lib/utils";

interface Event {
  id: string;
  title: string;
  startDate: string;
  endDate: string | null;
  allDay: boolean;
  category: string;
  color: string;
}

interface CalendarViewProps {
  initialEvents: Event[];
}

type ViewMode = "day" | "month" | "year";

export function CalendarView({ initialEvents }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Month view calculations
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  // Year view calculations
  const yearStart = startOfYear(currentDate);
  const yearEnd = endOfYear(currentDate);
  const months = eachMonthOfInterval({ start: yearStart, end: yearEnd });

  // Day view calculations - midnight to midnight (24 hours)
  const dayStart = startOfDay(currentDate);
  const dayEnd = setHours(startOfDay(currentDate), 23);
  const hours = eachHourOfInterval({ start: dayStart, end: dayEnd });

  const goToPrevious = () => {
    switch (viewMode) {
      case "day":
        setCurrentDate(subDays(currentDate, 1));
        break;
      case "month":
        setCurrentDate(subMonths(currentDate, 1));
        break;
      case "year":
        setCurrentDate(subYears(currentDate, 1));
        break;
    }
  };

  const goToNext = () => {
    switch (viewMode) {
      case "day":
        setCurrentDate(addDays(currentDate, 1));
        break;
      case "month":
        setCurrentDate(addMonths(currentDate, 1));
        break;
      case "year":
        setCurrentDate(addYears(currentDate, 1));
        break;
    }
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(new Date());
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = new Date(e.target.value);
    if (!isNaN(newDate.getTime())) {
      setCurrentDate(newDate);
      setSelectedDate(newDate);
      setShowDatePicker(false);
    }
  };

  const getEventsForDay = (day: Date) => {
    return initialEvents.filter((event) => {
      const eventDate = parseISO(event.startDate);
      return isSameDay(eventDate, day);
    });
  };

  const getEventsForMonth = (month: Date) => {
    return initialEvents.filter((event) => {
      const eventDate = parseISO(event.startDate);
      return isSameMonth(eventDate, month) && isSameYear(eventDate, month);
    });
  };

  const getEventsForHour = (hour: Date) => {
    return initialEvents.filter((event) => {
      if (event.allDay) return false;
      const eventDate = parseISO(event.startDate);
      return isSameDay(eventDate, currentDate) && eventDate.getHours() === hour.getHours();
    });
  };

  const getAllDayEvents = () => {
    return initialEvents.filter((event) => {
      const eventDate = parseISO(event.startDate);
      return event.allDay && isSameDay(eventDate, currentDate);
    });
  };

  const selectedDayEvents = selectedDate ? getEventsForDay(selectedDate) : [];

  // Generate year options for dropdown
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 21 }, (_, i) => currentYear - 10 + i);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            {/* Clickable header with date picker */}
            <div className="flex items-center gap-2">
              {viewMode === "day" && (
                <button
                  onClick={() => setShowDatePicker(!showDatePicker)}
                  className="text-xl font-semibold hover:text-primary transition-colors flex items-center gap-2"
                >
                  {format(currentDate, "EEEE, MMMM d, yyyy")}
                  <Calendar className="h-4 w-4" />
                </button>
              )}
              {viewMode === "month" && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setViewMode("year")}
                    className="text-xl font-semibold hover:text-primary transition-colors"
                  >
                    {format(currentDate, "MMMM")}
                  </button>
                  <select
                    value={currentDate.getFullYear()}
                    onChange={(e) => {
                      const newDate = new Date(currentDate);
                      newDate.setFullYear(parseInt(e.target.value));
                      setCurrentDate(newDate);
                    }}
                    className="text-xl font-semibold bg-transparent hover:text-primary transition-colors cursor-pointer border-none outline-none"
                  >
                    {years.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {viewMode === "year" && (
                <select
                  value={currentDate.getFullYear()}
                  onChange={(e) => {
                    const newDate = new Date(currentDate);
                    newDate.setFullYear(parseInt(e.target.value));
                    setCurrentDate(newDate);
                  }}
                  className="text-xl font-semibold bg-transparent hover:text-primary transition-colors cursor-pointer border-none outline-none"
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* View mode selector */}
              <div className="flex rounded-lg border p-1 bg-muted/30 mr-2">
                {(["day", "month", "year"] as ViewMode[]).map((mode) => (
                  <Button
                    key={mode}
                    variant="ghost"
                    size="sm"
                    className={cn(
                      "px-3 capitalize",
                      viewMode === mode && "bg-background shadow-sm"
                    )}
                    onClick={() => setViewMode(mode)}
                  >
                    {mode}
                  </Button>
                ))}
              </div>
              <Button variant="outline" size="sm" onClick={goToToday}>
                Today
              </Button>
              <Button variant="outline" size="icon" onClick={goToPrevious}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={goToNext}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Date picker popup for day view */}
          {showDatePicker && viewMode === "day" && (
            <div className="mb-4 p-3 border rounded-lg bg-muted/30">
              <label className="text-sm font-medium mb-2 block">Jump to date:</label>
              <Input
                type="date"
                value={format(currentDate, "yyyy-MM-dd")}
                onChange={handleDateChange}
                className="w-auto"
              />
            </div>
          )}

          {/* Day View */}
          {viewMode === "day" && (
            <div className="space-y-2">
              {/* All day events */}
              {getAllDayEvents().length > 0 && (
                <div className="border-b pb-2 mb-2">
                  <div className="text-sm font-medium text-muted-foreground mb-1">All Day</div>
                  <div className="space-y-1">
                    {getAllDayEvents().map((event) => (
                      <div
                        key={event.id}
                        className="text-sm rounded px-2 py-1 text-white"
                        style={{ backgroundColor: event.color }}
                      >
                        {event.title}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* Hourly timeline - midnight to midnight */}
              <div className="space-y-0 border rounded-lg overflow-hidden max-h-[600px] overflow-y-auto">
                {hours.map((hour) => {
                  const hourEvents = getEventsForHour(hour);
                  return (
                    <div
                      key={hour.toISOString()}
                      className="flex border-b last:border-b-0 min-h-[40px]"
                    >
                      <div className="w-16 p-2 text-sm text-muted-foreground border-r bg-muted/30 flex-shrink-0">
                        {format(hour, "h a")}
                      </div>
                      <div className="flex-1 p-1">
                        {hourEvents.map((event) => (
                          <div
                            key={event.id}
                            className="text-sm rounded px-2 py-1 text-white mb-1"
                            style={{ backgroundColor: event.color }}
                          >
                            {event.title}
                            {event.endDate && (
                              <span className="ml-1 opacity-80">
                                ({format(parseISO(event.startDate), "h:mm")}-
                                {format(parseISO(event.endDate), "h:mm a")})
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Month View */}
          {viewMode === "month" && (
            <div className="grid grid-cols-7 gap-px bg-muted rounded-lg overflow-hidden">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div
                  key={day}
                  className="bg-muted-foreground/10 p-2 text-center text-sm font-medium"
                >
                  {day}
                </div>
              ))}

              {days.map((day) => {
                const dayEvents = getEventsForDay(day);
                const isCurrentMonth = isSameMonth(day, currentDate);
                const isSelected = selectedDate && isSameDay(day, selectedDate);

                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => {
                      setSelectedDate(day);
                      setCurrentDate(day);
                      setViewMode("day");
                    }}
                    className={cn(
                      "bg-background p-2 min-h-[80px] text-left transition-colors hover:bg-accent",
                      !isCurrentMonth && "text-muted-foreground bg-muted/30",
                      isSelected && "ring-2 ring-primary",
                      isToday(day) && "bg-primary/10"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex h-6 w-6 items-center justify-center rounded-full text-sm",
                        isToday(day) && "bg-primary text-primary-foreground"
                      )}
                    >
                      {format(day, "d")}
                    </span>
                    <div className="mt-1 space-y-1">
                      {dayEvents.slice(0, 2).map((event) => (
                        <div
                          key={event.id}
                          className="text-xs truncate rounded px-1 py-0.5 text-white"
                          style={{ backgroundColor: event.color }}
                        >
                          {event.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-xs text-muted-foreground">
                          +{dayEvents.length - 2} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Year View */}
          {viewMode === "year" && (
            <div className="grid grid-cols-3 md:grid-cols-4 gap-4">
              {months.map((month) => {
                const monthEvents = getEventsForMonth(month);
                const isCurrentMonth = isSameMonth(month, new Date());

                return (
                  <button
                    key={month.toISOString()}
                    onClick={() => {
                      setCurrentDate(month);
                      setViewMode("month");
                    }}
                    className={cn(
                      "p-4 rounded-lg border text-left transition-colors hover:bg-accent",
                      isCurrentMonth && "ring-2 ring-primary bg-primary/5"
                    )}
                  >
                    <div className="font-medium mb-2">{format(month, "MMMM")}</div>
                    {monthEvents.length > 0 ? (
                      <div className="space-y-1">
                        {monthEvents.slice(0, 3).map((event) => (
                          <div
                            key={event.id}
                            className="text-xs truncate flex items-center gap-1"
                          >
                            <div
                              className="h-2 w-2 rounded-full flex-shrink-0"
                              style={{ backgroundColor: event.color }}
                            />
                            <span className="truncate">{event.title}</span>
                          </div>
                        ))}
                        {monthEvents.length > 3 && (
                          <div className="text-xs text-muted-foreground">
                            +{monthEvents.length - 3} more
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">No events</p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <h3 className="font-semibold mb-4">
            {selectedDate
              ? format(selectedDate, "EEEE, MMMM d")
              : "Select a day"}
          </h3>
          {selectedDate ? (
            selectedDayEvents.length > 0 ? (
              <div className="space-y-3">
                {selectedDayEvents.map((event) => (
                  <div
                    key={event.id}
                    className="rounded-lg border p-3 space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: event.color }}
                      />
                      <span className="font-medium">{event.title}</span>
                    </div>
                    {!event.allDay && (
                      <p className="text-sm text-muted-foreground">
                        {format(parseISO(event.startDate), "h:mm a")}
                        {event.endDate &&
                          ` - ${format(parseISO(event.endDate), "h:mm a")}`}
                      </p>
                    )}
                    {event.allDay && (
                      <p className="text-sm text-muted-foreground">All day</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No events scheduled
              </p>
            )
          ) : (
            <p className="text-sm text-muted-foreground">
              Click on a day to see events
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
