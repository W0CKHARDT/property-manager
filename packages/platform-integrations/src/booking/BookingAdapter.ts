import axios from 'axios';
import { parseString } from 'xml2js';
import { promisify } from 'util';

const parseXML = promisify(parseString);

// Questa classe gestisce la comunicazione con Booking.com
export class BookingAdapter {
  private apiKey: string;
  private apiSecret: string;
  private baseUrl: string;

  // Il costruttore riceve le chiavi che inserirai nel sito
  constructor(apiKey: string, apiSecret: string) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.baseUrl = 'https://api.booking.com/v1'; // Indirizzo vero di Booking.com
  }

  // Fa una chiamata generica a Booking.com
  private async request(endpoint: string, params: any = {}) {
    const url = `${this.baseUrl}/${endpoint}`;
    // Crea una password base64 con apiKey e apiSecret
    const auth = Buffer.from(`${this.apiKey}:${this.apiSecret}`).toString('base64');

    try {
      const response = await axios.post(url, params, {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/xml',
        },
      });
      // Trasforma la risposta XML in un oggetto JavaScript
      const result = await parseXML(response.data);
      return result;
    } catch (error) {
      console.error('Booking.com API error:', error);
      throw error;
    }
  }

  // Scarica il calendario da Booking.com per una proprietà
  async getCalendar(propertyId: string, startDate: Date, endDate: Date) {
    const params = {
      property_id: propertyId,
      from: startDate.toISOString().split('T')[0],
      to: endDate.toISOString().split('T')[0],
    };
    const response = await this.request('get_availability', params);
    // Estrae i blocchi (periodi occupati) dalla risposta
    const blocks = response.availability.block || [];
    return blocks.map((block: any) => ({
      startDate: new Date(block.$.start_date),
      endDate: new Date(block.$.end_date),
      status: block.$.status === 'blocked' ? 'BLOCKED' : 'AVAILABLE',
      source: 'BOOKING',
      sourceId: block.$.id,
    }));
  }

  // Invia i blocchi (date occupate) del nostro calendario a Booking.com
  async updateCalendar(propertyId: string, blocks: any[]) {
    const xmlBlocks = blocks.map(block => ({
      $: {
        start_date: block.startDate.toISOString().split('T')[0],
        end_date: block.endDate.toISOString().split('T')[0],
        status: block.status === 'BLOCKED' ? 'blocked' : 'available',
      },
    }));
    const params = {
      property_id: propertyId,
      blocks: { block: xmlBlocks },
    };
    await this.request('set_availability', params);
  }
}