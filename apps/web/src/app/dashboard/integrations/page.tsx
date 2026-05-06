'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../../lib/api';

export default function IntegrationsPage() {
  const [airbnbStatus, setAirbnbStatus] = useState({ connected: false, lastSyncAt: null });
  const [bookingStatus, setBookingStatus] = useState({ connected: false, hasApiKey: false, lastSyncAt: null });
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    Promise.all([
      apiFetch('/platforms/airbnb/status'),
      apiFetch('/platforms/booking/status'),
    ]).then(([airbnb, booking]) => {
      setAirbnbStatus(airbnb);
      setBookingStatus(booking);
      setLoading(false);
    }).catch(console.error);
  }, []);

  const connectAirbnb = async () => {
    await apiFetch('/platforms/airbnb/auth', { method: 'GET' });
    const status = await apiFetch('/platforms/airbnb/status');
    setAirbnbStatus(status);
  };

  const connectBooking = async () => {
    if (!apiKey || !apiSecret) {
      alert('Inserisci API Key e Secret');
      return;
    }
    await apiFetch(`/platforms/booking/auth?apiKey=${encodeURIComponent(apiKey)}&apiSecret=${encodeURIComponent(apiSecret)}`, { method: 'GET' });
    const status = await apiFetch('/platforms/booking/status');
    setBookingStatus(status);
    setShowBookingForm(false);
    setApiKey('');
    setApiSecret('');
  };

  const importFromBooking = async () => {
    setImporting(true);
    try {
      const res = await apiFetch('/admin/import-booking-properties', { method: 'POST' });
      alert(`✅ Importate ${res.created} nuove proprietà da Booking.com!`);
      window.location.reload();
    } catch (err: any) {
      alert(`❌ Errore: ${err.message}`);
    } finally {
      setImporting(false);
    }
  };

  if (loading) return <div className="p-8">Caricamento...</div>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Integrazioni</h1>

      {/* BOX AIRBNB */}
      <div className="border rounded p-4">
        <h2 className="text-xl font-semibold">Airbnb</h2>
        <p>Stato: {airbnbStatus.connected ? '✅ Connesso' : '❌ Non connesso'}</p>
        {airbnbStatus.lastSyncAt && (
          <p>Ultima sync: {new Date(airbnbStatus.lastSyncAt).toLocaleString()}</p>
        )}
        <button
          onClick={connectAirbnb}
          className="mt-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {airbnbStatus.connected ? 'Riconnetti' : 'Connetti Airbnb'}
        </button>
      </div>

      {/* BOX BOOKING.COM */}
      <div className="border rounded p-4 mt-4">
        <h2 className="text-xl font-semibold">Booking.com</h2>
        <p>Stato: {bookingStatus.connected ? '✅ Connesso' : '❌ Non connesso'}</p>
        {bookingStatus.hasApiKey && <p>API Key configurata ✅</p>}
        {bookingStatus.lastSyncAt && <p>Ultima sync: {new Date(bookingStatus.lastSyncAt).toLocaleString()}</p>}

        {!showBookingForm ? (
          <button
            onClick={() => setShowBookingForm(true)}
            className="mt-2 bg-blue-600 text-white px-4 py-2 rounded"
          >
            {bookingStatus.connected ? 'Riconnetti' : 'Connetti Booking.com'}
          </button>
        ) : (
          <div className="mt-2">
            <input
              type="text"
              placeholder="API Key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="border p-2 w-full mb-2 rounded"
            />
            <input
              type="password"
              placeholder="API Secret"
              value={apiSecret}
              onChange={(e) => setApiSecret(e.target.value)}
              className="border p-2 w-full mb-2 rounded"
            />
            <div className="flex gap-2">
              <button onClick={connectBooking} className="bg-green-600 text-white px-4 py-2 rounded">
                Salva
              </button>
              <button onClick={() => setShowBookingForm(false)} className="bg-gray-400 text-white px-4 py-2 rounded">
                Annulla
              </button>
            </div>
          </div>
        )}
      </div>

      {/* BOTTONE PER IMPORTARE PROPRIETÀ DA BOOKING */}
      <div className="border rounded p-4 mt-4 bg-blue-50">
        <h2 className="text-xl font-semibold">🏠 Importa Proprietà da Booking.com</h2>
        <p className="text-sm text-gray-600 mb-2">
          Clicca il bottone per prendere tutte le tue case da Booking e metterle nel gestionale
        </p>
        <button
          onClick={importFromBooking}
          disabled={importing}
          className="bg-green-600 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {importing ? 'Importazione in corso...' : '📥 Importa proprietà da Booking'}
        </button>
      </div>
    </div>
  );
}