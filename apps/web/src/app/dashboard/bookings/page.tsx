'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../../lib/api';

interface Property {
  id: string;
  internalName: string;
}

interface Booking {
  id: string;
  guestName: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmount: number;
  status: string;
  property: { internalName: string };
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    propertyId: '',
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    adults: '1',
    children: '0',
    infants: '0',
    checkInDate: '',
    checkOutDate: '',
    totalAmount: '',
    specialRequests: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Carica prenotazioni e proprietà
  useEffect(() => {
    Promise.all([
      apiFetch<Booking[]>('/bookings'),
      apiFetch<Property[]>('/properties'),
    ])
      .then(([bookingsData, propertiesData]) => {
        setBookings(bookingsData);
        setProperties(propertiesData);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: formData.propertyId,
          guestName: formData.guestName,
          guestEmail: formData.guestEmail,
          guestPhone: formData.guestPhone,
          adults: parseInt(formData.adults),
          children: parseInt(formData.children),
          infants: parseInt(formData.infants),
          checkInDate: formData.checkInDate,
          checkOutDate: formData.checkOutDate,
          totalAmount: parseFloat(formData.totalAmount),
          specialRequests: formData.specialRequests,
        }),
      });
      setShowForm(false);
      // Ricarica lista
      const updated = await apiFetch<Booking[]>('/bookings');
      setBookings(updated);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8">Caricamento...</div>;

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Prenotazioni</h1>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          + Nuova prenotazione
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-auto">
            <h2 className="text-xl font-bold mb-4">Nuova prenotazione</h2>
            <form onSubmit={handleSubmit}>
              <select name="propertyId" value={formData.propertyId} onChange={handleChange} className="w-full border p-2 mb-2 rounded" required>
                <option value="">Seleziona proprietà</option>
                {properties.map(p => <option key={p.id} value={p.id}>{p.internalName}</option>)}
              </select>
              <input name="guestName" placeholder="Nome ospite*" value={formData.guestName} onChange={handleChange} className="w-full border p-2 mb-2 rounded" required />
              <input name="guestEmail" type="email" placeholder="Email" value={formData.guestEmail} onChange={handleChange} className="w-full border p-2 mb-2 rounded" />
              <input name="guestPhone" placeholder="Telefono" value={formData.guestPhone} onChange={handleChange} className="w-full border p-2 mb-2 rounded" />
              <div className="flex gap-2 mb-2">
                <input name="adults" type="number" placeholder="Adulti" value={formData.adults} onChange={handleChange} className="w-1/3 border p-2 rounded" />
                <input name="children" type="number" placeholder="Bambini" value={formData.children} onChange={handleChange} className="w-1/3 border p-2 rounded" />
                <input name="infants" type="number" placeholder="Neonati" value={formData.infants} onChange={handleChange} className="w-1/3 border p-2 rounded" />
              </div>
              <input name="checkInDate" type="date" placeholder="Check-in*" value={formData.checkInDate} onChange={handleChange} className="w-full border p-2 mb-2 rounded" required />
              <input name="checkOutDate" type="date" placeholder="Check-out*" value={formData.checkOutDate} onChange={handleChange} className="w-full border p-2 mb-2 rounded" required />
              <input name="totalAmount" type="number" step="0.01" placeholder="Importo totale*" value={formData.totalAmount} onChange={handleChange} className="w-full border p-2 mb-2 rounded" required />
              <textarea name="specialRequests" placeholder="Richieste speciali" value={formData.specialRequests} onChange={handleChange} className="w-full border p-2 mb-2 rounded" rows={2} />
              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded">Annulla</button>
                <button type="submit" disabled={submitting} className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50">
                  {submitting ? 'Salvataggio...' : 'Salva'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {bookings.length === 0 ? (
        <p>Nessuna prenotazione.</p>
      ) : (
        <table className="min-w-full border">
          <thead className="bg-gray-100">
            <tr>
              <th className="border p-2">Ospite</th>
              <th className="border p-2">Proprietà</th>
              <th className="border p-2">Check-in</th>
              <th className="border p-2">Check-out</th>
              <th className="border p-2">Importo</th>
              <th className="border p-2">Stato</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map(b => (
              <tr key={b.id}>
                <td className="border p-2">{b.guestName}</td>
                <td className="border p-2">{b.property.internalName}</td>
                <td className="border p-2">{new Date(b.checkInDate).toLocaleDateString()}</td>
                <td className="border p-2">{new Date(b.checkOutDate).toLocaleDateString()}</td>
                <td className="border p-2">{b.totalAmount} €</td>
                <td className="border p-2">{b.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}