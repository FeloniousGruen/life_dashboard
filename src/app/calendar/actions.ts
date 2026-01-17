"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import ICAL from "ical.js";

export async function addEvent(formData: FormData) {
  const title = formData.get("title") as string;
  const category = formData.get("category") as string;
  const startDate = new Date(formData.get("startDate") as string);
  const endDateStr = formData.get("endDate") as string;
  const endDate = endDateStr ? new Date(endDateStr) : null;
  const allDay = formData.get("allDay") === "on";
  const location = formData.get("location") as string | null;
  const description = formData.get("description") as string | null;
  const color = formData.get("color") as string;

  await prisma.event.create({
    data: {
      title,
      category,
      startDate,
      endDate,
      allDay,
      location: location || null,
      description: description || null,
      color,
      source: "local",
    },
  });

  revalidatePath("/calendar");
  revalidatePath("/");
}

export async function deleteEvent(eventId: string) {
  await prisma.event.delete({
    where: { id: eventId },
  });

  revalidatePath("/calendar");
  revalidatePath("/");
}

// Color palette for imported events
const importColors = [
  "#3b82f6", // blue
  "#22c55e", // green
  "#a855f7", // purple
  "#f97316", // orange
  "#ec4899", // pink
];

function getColorForCategory(category: string): string {
  // Simple hash to get consistent color for same category
  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = category.charCodeAt(i) + ((hash << 5) - hash);
  }
  return importColors[Math.abs(hash) % importColors.length];
}

interface ParsedEvent {
  title: string;
  startDate: Date;
  endDate: Date | null;
  allDay: boolean;
  location: string | null;
  description: string | null;
  category: string;
}

function parseICSContent(content: string): ParsedEvent[] {
  const events: ParsedEvent[] = [];

  try {
    const jcalData = ICAL.parse(content);
    const comp = new ICAL.Component(jcalData);
    const vevents = comp.getAllSubcomponents("vevent");

    for (const vevent of vevents) {
      const event = new ICAL.Event(vevent);

      // Skip events without a start date
      if (!event.startDate) continue;

      const startDate = event.startDate.toJSDate();
      const endDate = event.endDate ? event.endDate.toJSDate() : null;

      // Check if it's an all-day event
      const allDay = event.startDate.isDate;

      // Get summary (title)
      const title = event.summary || "Untitled Event";

      // Get location
      const location = event.location || null;

      // Get description
      const description = event.description || null;

      // Try to determine category from categories property or default to "imported"
      let category = "imported";
      const categoriesProp = vevent.getFirstPropertyValue("categories");
      if (categoriesProp) {
        category = Array.isArray(categoriesProp)
          ? categoriesProp[0]?.toLowerCase() || "imported"
          : categoriesProp.toLowerCase();
      }

      events.push({
        title,
        startDate,
        endDate,
        allDay,
        location,
        description,
        category,
      });
    }
  } catch (error) {
    console.error("Error parsing ICS:", error);
    throw new Error("Failed to parse ICS content");
  }

  return events;
}

export async function importFromICS(
  content: string
): Promise<{ success: boolean; count?: number; error?: string }> {
  try {
    const parsedEvents = parseICSContent(content);

    if (parsedEvents.length === 0) {
      return { success: false, error: "No events found in file" };
    }

    // Create events in database
    const createPromises = parsedEvents.map((event) =>
      prisma.event.create({
        data: {
          title: event.title,
          startDate: event.startDate,
          endDate: event.endDate,
          allDay: event.allDay,
          location: event.location,
          description: event.description,
          category: event.category,
          color: getColorForCategory(event.category),
          source: "ics",
        },
      })
    );

    await Promise.all(createPromises);

    revalidatePath("/calendar");
    revalidatePath("/");

    return { success: true, count: parsedEvents.length };
  } catch (error) {
    console.error("Import error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to import events",
    };
  }
}

export async function importFromURL(
  url: string,
  source: "google" | "microsoft"
): Promise<{ success: boolean; count?: number; error?: string }> {
  try {
    // Fetch the ICS content from the URL
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Life Dashboard Calendar Import",
      },
    });

    if (!response.ok) {
      return {
        success: false,
        error: `Failed to fetch calendar: ${response.status} ${response.statusText}`,
      };
    }

    const content = await response.text();

    // Check if it looks like ICS content
    if (!content.includes("BEGIN:VCALENDAR")) {
      return {
        success: false,
        error: "URL does not point to a valid calendar file. Make sure you're using the ICS/iCal URL.",
      };
    }

    const parsedEvents = parseICSContent(content);

    if (parsedEvents.length === 0) {
      return { success: false, error: "No events found in calendar" };
    }

    // Create events in database
    const createPromises = parsedEvents.map((event) =>
      prisma.event.create({
        data: {
          title: event.title,
          startDate: event.startDate,
          endDate: event.endDate,
          allDay: event.allDay,
          location: event.location,
          description: event.description,
          category: event.category,
          color: getColorForCategory(event.category),
          source: source,
        },
      })
    );

    await Promise.all(createPromises);

    revalidatePath("/calendar");
    revalidatePath("/");

    return { success: true, count: parsedEvents.length };
  } catch (error) {
    console.error("Import error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to import events",
    };
  }
}
