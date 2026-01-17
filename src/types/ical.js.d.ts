declare module "ical.js" {
  export function parse(input: string): any[];

  export class Component {
    constructor(jCal: any[] | string, parent?: Component);
    getAllSubcomponents(name?: string): Component[];
    getFirstSubcomponent(name?: string): Component | null;
    getFirstPropertyValue(name: string): any;
    getFirstProperty(name: string): Property | null;
    getAllProperties(name?: string): Property[];
    addSubcomponent(component: Component): void;
    removeSubcomponent(component: Component): boolean;
    addProperty(property: Property): void;
    removeProperty(property: Property): boolean;
    toJSON(): any[];
    toString(): string;
    name: string;
  }

  export class Event {
    constructor(component?: Component, options?: { strictExceptions?: boolean; exceptions?: Component[] });
    readonly startDate: Time;
    readonly endDate: Time;
    readonly summary: string;
    readonly location: string;
    readonly description: string;
    readonly uid: string;
    readonly recurrenceId: Time | null;
    readonly sequence: number;
    readonly duration: Duration;
    readonly organizer: string;
    readonly attendees: Property[];
    isRecurring(): boolean;
    isRecurrenceException(): boolean;
  }

  export class Time {
    constructor(data?: {
      year?: number;
      month?: number;
      day?: number;
      hour?: number;
      minute?: number;
      second?: number;
      isDate?: boolean;
      timezone?: string;
    });
    toJSDate(): Date;
    readonly isDate: boolean;
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly hour: number;
    readonly minute: number;
    readonly second: number;
    readonly timezone: string;
    static fromJSDate(date: Date, useUTC?: boolean): Time;
    static now(): Time;
  }

  export class Duration {
    constructor(data?: {
      weeks?: number;
      days?: number;
      hours?: number;
      minutes?: number;
      seconds?: number;
      isNegative?: boolean;
    });
    toSeconds(): number;
    readonly weeks: number;
    readonly days: number;
    readonly hours: number;
    readonly minutes: number;
    readonly seconds: number;
    readonly isNegative: boolean;
  }

  export class Property {
    constructor(jCal: any[] | string, parent?: Component);
    getFirstValue(): any;
    getValues(): any[];
    setValue(value: any): void;
    toJSON(): any[];
    readonly name: string;
    readonly type: string;
  }

  export class Timezone {
    constructor(data: Component | { component: Component; tzid?: string });
    static localTimezone: Timezone;
    static utcTimezone: Timezone;
    readonly tzid: string;
  }
}
