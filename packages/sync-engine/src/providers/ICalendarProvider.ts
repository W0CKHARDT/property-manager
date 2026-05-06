export interface ICalendarProvider {
  fetchAvailability(propertyId: string, icalUrl: string): Promise<any[]>;
}