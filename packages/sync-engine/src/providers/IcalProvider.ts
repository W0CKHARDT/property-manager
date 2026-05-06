import * as ical from 'node-ical';
import { ICalendarProvider } from './ICalendarProvider';

export class IcalProvider implements ICalendarProvider {
  async fetchAvailability(propertyId: string, icalUrl: string): Promise<any[]> {
    console.log(`🔄 [iCal] Fetching availability for property ${propertyId}`);
    try {
      const events = await ical.async.fromURL(icalUrl);
      const blocks: any[] = [];

      for (const key in events) {
        const event = events[key];
        // node-ical restituisce oggetti con .type, .start, .end
        if (event.type === 'VEVENT' && event.start && event.end) {
          blocks.push({
            startDate: event.start,
            endDate: event.end,
            status: 'BOOKED',
            source: 'AIRBNB',
            notes: event.summary || 'Prenotazione da iCal',
          });
        }
      }
      return blocks;
    } catch (error) {
      console.error(`❌ [iCal] Error fetching for property ${propertyId}:`, error);
      return [];
    }
  }
}