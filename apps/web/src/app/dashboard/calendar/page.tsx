'use client';

import { useEffect, useState } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay, addMonths, subMonths } from 'date-fns';
import it from 'date-fns/locale/it';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { apiFetch } from '../../../../lib/api';

const locales = { it };
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales,
});

interface Event {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
}

export default function CalendarPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [properties, setProperties] = useState<{ id: string; internalName: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());

  // Carica le proprietà
  useEffect(() => {
    apiFetch('/properties')
      .then(data => {
        setProperties(data);
        if (data.length > 0) setSelectedPropertyId(data[0].id);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Carica gli eventi quando cambia proprietà o mese
  useEffect(() => {
    if (!selectedPropertyId) return;
    
    const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    
    apiFetch(`/availability/${selectedPropertyId}`)
      .then((blocks: any[]) => {
        const mapped = blocks.map(block => ({
          id: block.id,
          title: block.status === 'BOOKED' ? '📅 Prenotato' : '🔒 Bloccato',
          start: new Date(block.startDate),
          end: new Date(block.endDate),
          allDay: true,
        }));
        setEvents(mapped);
      })
      .catch(console.error);
  }, [selectedPropertyId, currentDate]);

  const handleNavigate = (date: Date) => {
    setCurrentDate(date);
  };

  if (loading) return <div className="p-8">Caricamento proprietà...</div>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Calendario disponibilità</h1>
      
      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">Proprietà</label>
        <select
          value={selectedPropertyId}
          onChange={(e) => setSelectedPropertyId(e.target.value)}
          className="border p-2 rounded w-full max-w-md"
        >
          {properties.map(p => (
            <option key={p.id} value={p.id}>{p.internalName}</option>
          ))}
        </select>
      </div>

      <div style={{ height: 600 }}>
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          date={currentDate}
          onNavigate={handleNavigate}
          style={{ height: '100%' }}
          culture="it"
          defaultView="month"
          views={['month', 'week', 'day']}
          messages={{
            next: 'Prossimo',
            previous: 'Precedente',
            today: 'Oggi',
            month: 'Mese',
            week: 'Settimana',
            day: 'Giorno',
          }}
        />
      </div>
    </div>
  );
}