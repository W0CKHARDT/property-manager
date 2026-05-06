import axios from 'axios';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const BOOKING_API_URL = 'https://supply-xml.booking.com/hotels/ota/OTA_HotelDescriptiveContentNotif';
const USERNAME = process.env.BOOKING_USERNAME || '';
const PASSWORD = process.env.BOOKING_PASSWORD || '';

interface BookingProperty {
  hotelId: string;
  name: string;
  city: string;
  country: string;
}

export async function fetchBookingProperties(): Promise<BookingProperty[]> {
  if (!USERNAME || !PASSWORD) {
    console.warn('⚠️ Credenziali Booking non configurate nel .env');
    return [];
  }

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
  <OTA_HotelDescriptiveContentNotifRQ TimeStamp="${new Date().toISOString()}" Target="Test">
    <HotelDescriptiveContents HotelRef="ALL"/>
  </OTA_HotelDescriptiveContentNotifRQ>`;

  try {
    const response = await axios.post(BOOKING_API_URL, xmlBody, {
      auth: { username: USERNAME, password: PASSWORD },
      headers: { 'Content-Type': 'application/xml' },
      timeout: 30000,
    });

    // Parsing manuale veloce senza xml2js (per evitare dipendenze)
    const data = response.data;
    const hotelMatches = data.match(/HotelCode="([^"]+)"/g);
    const nameMatches = data.match(/<HotelName>([^<]+)<\/HotelName>/g);
    const cityMatches = data.match(/<CityName>([^<]+)<\/CityName>/g);
    const countryMatches = data.match(/<CountryName>([^<]+)<\/CountryName>/g);

    if (!hotelMatches) return [];

    const properties: BookingProperty[] = [];
    for (let i = 0; i < hotelMatches.length; i++) {
      const hotelId = hotelMatches[i].match(/HotelCode="([^"]+)"/)?.[1] || '';
      const name = nameMatches?.[i]?.match(/<HotelName>([^<]+)<\/HotelName>/)?.[1] || 'Senza nome';
      const city = cityMatches?.[i]?.match(/<CityName>([^<]+)<\/CityName>/)?.[1] || '';
      const country = countryMatches?.[i]?.match(/<CountryName>([^<]+)<\/CountryName>/)?.[1] || '';
      properties.push({ hotelId, name, city, country });
    }
    return properties;
  } catch (error) {
    console.error('❌ Errore fetchBookingProperties:', error);
    return [];
  }
}

export async function importBookingProperties(accountId: string) {
  console.log('🔄 Importazione proprietà da Booking per account:', accountId);
  const properties = await fetchBookingProperties();
  let created = 0;

  for (const prop of properties) {
    const exists = await prisma.properties.findFirst({
      where: { accountId, icalUrl: prop.hotelId },
    });
    if (!exists) {
      await prisma.properties.create({
        data: {
          id: Math.random().toString(36).substring(2, 15),
          accountId,
          internalName: prop.name.substring(0, 100),
          city: prop.city,
          basePrice: 0,
          maxGuests: 2,
          bedrooms: 1,
          bathrooms: 1,
          icalUrl: prop.hotelId,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });
      created++;
      console.log(`✅ Creata proprietà: ${prop.name}`);
    }
  }
  console.log(`📊 Totale: ${properties.length}, Nuove: ${created}`);
  return { total: properties.length, created };
}