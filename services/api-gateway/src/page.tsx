'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';

interface Property {
  id: string;
  internalName: string;
  city: string;
  basePrice: number;
  icalUrl?: string;
}

interface MaintenanceContact {
  id: string;
  name: string;
  phone: string;
  email?: string;
  category: string;
  notes?: string;
  isPreferred: boolean;
}

interface GuestHistory {
  id: string;
  guestName: string;
  guestEmail?: string;
  guestPhone?: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  notes?: string;
  totalAmount?: number;
}

export default function PropertyDetailPage() {
  const { id } = useParams();
  const [property, setProperty] = useState<Property | null>(null);
  const [icalUrl, setIcalUrl] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [maintenanceContacts, setMaintenanceContacts] = useState<MaintenanceContact[]>([]);
  const [guestHistory, setGuestHistory] = useState<GuestHistory[]>([]);
  const [showMaintenanceForm, setShowMaintenanceForm] = useState(false);
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [editingMaintenance, setEditingMaintenance] = useState<MaintenanceContact | null>(null);
  const [maintenanceForm, setMaintenanceForm] = useState({
    name: '',
    phone: '',
    email: '',
    category: 'generico',
    notes: '',
    isPreferred: false,
  });
  const [guestForm, setGuestForm] = useState({
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    checkInDate: '',
    checkOutDate: '',
    notes: '',
    totalAmount: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Carica i dati della proprietà
  useEffect(() => {
    apiFetch(`/properties/${id}`)
      .then(setProperty)
      .catch(console.error);
  }, [id]);

  // Carica i contatti di manutenzione
  const loadMaintenance = async () => {
    try {
      const data = await apiFetch(`/maintenance/${id}`);
      setMaintenanceContacts(data);
    } catch (err) {
      console.error(err);
    }
  };

  // Carica lo storico ospiti
  const loadGuests = async () => {
    try {
      const data = await apiFetch(`/guests/${id}`);
      setGuestHistory(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (id) {
      loadMaintenance();
      loadGuests();
    }
  }, [id]);

  // Salva URL iCal
  const saveIcalUrl = async () => {
    await apiFetch(`/properties/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ icalUrl }),
    });
    alert('URL iCal salvato');
    setProperty((prev: any) => ({ ...prev, icalUrl }));
  };

  // Sincronizza calendario
  const syncNow = async () => {
    setSyncing(true);
    await apiFetch(`/properties/${id}/sync-ical`, { method: 'POST' });
    alert('Sincronizzazione avviata! Attendi qualche minuto.');
    setSyncing(false);
  };

  // Gestione contatti manutenzione
  const handleMaintenanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = { ...maintenanceForm, propertyId: id };
    if (editingMaintenance) {
      await apiFetch(`/maintenance/${editingMaintenance.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    } else {
      await apiFetch('/maintenance', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    setShowMaintenanceForm(false);
    setEditingMaintenance(null);
    setMaintenanceForm({ name: '', phone: '', email: '', category: 'generico', notes: '', isPreferred: false });
    loadMaintenance();
    setSubmitting(false);
  };

  const deleteMaintenance = async (contactId: string) => {
    if (!confirm('Eliminare questo contatto?')) return;
    await apiFetch(`/maintenance/${contactId}`, { method: 'DELETE' });
    loadMaintenance();
  };

  const editMaintenance = (contact: MaintenanceContact) => {
    setEditingMaintenance(contact);
    setMaintenanceForm({
      name: contact.name,
      phone: contact.phone,
      email: contact.email || '',
      category: contact.category,
      notes: contact.notes || '',
      isPreferred: contact.isPreferred,
    });
    setShowMaintenanceForm(true);
  };

  // Gestione storico ospiti
  const handleGuestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await apiFetch('/guests', {
      method: 'POST',
      body: JSON.stringify({ ...guestForm, propertyId: id }),
    });
    setShowGuestForm(false);
    setGuestForm({ guestName: '', guestEmail: '', guestPhone: '', checkInDate: '', checkOutDate: '', notes: '', totalAmount: '' });
    loadGuests();
    setSubmitting(false);
  };

  const deleteGuest = async (guestId: string) => {
    if (!confirm('Eliminare questo soggiorno?')) return;
    await apiFetch(`/guests/${guestId}`, { method: 'DELETE' });
    loadGuests();
  };

  if (!property) return <div className="p-8">Caricamento...</div>;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">{property.internalName}</h1>
      <p className="text-gray-600 mb-6">{property.city} - {property.basePrice}€/notte</p>

      {/* SEZIONE iCal */}
      <div className="border rounded-lg p-4 mb-8">
        <h2 className="text-xl font-semibold mb-4">Sincronizzazione Calendario (iCal)</h2>
        <input
          type="text"
          className="w-full border p-2 rounded mb-2"
          placeholder="https://www.airbnb.it/calendar/ical/..."
          value={icalUrl || property.icalUrl || ''}
          onChange={(e) => setIcalUrl(e.target.value)}
        />
        <div className="flex gap-2">
          <button onClick={saveIcalUrl} className="bg-blue-600 text-white px-4 py-2 rounded">
            Salva URL
          </button>
          {property.icalUrl && (
            <button onClick={syncNow} disabled={syncing} className="bg-green-600 text-white px-4 py-2 rounded">
              {syncing ? 'Sincronizzazione...' : 'Sincronizza Ora'}
            </button>
          )}
        </div>
      </div>

      {/* SEZIONE CONTATTI MANUTENZIONE */}
      <div className="border rounded-lg p-4 mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">📞 Contatti Manutenzione</h2>
          <button onClick={() => setShowMaintenanceForm(true)} className="bg-blue-600 text-white px-3 py-1 rounded text-sm">
            + Aggiungi contatto
          </button>
        </div>

        {showMaintenanceForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-bold mb-4">{editingMaintenance ? 'Modifica contatto' : 'Nuovo contatto'}</h3>
              <form onSubmit={handleMaintenanceSubmit}>
                <input name="name" placeholder="Nome*" value={maintenanceForm.name} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, name: e.target.value })} className="w-full border p-2 mb-2 rounded" required />
                <input name="phone" placeholder="Telefono*" value={maintenanceForm.phone} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, phone: e.target.value })} className="w-full border p-2 mb-2 rounded" required />
                <input name="email" placeholder="Email" value={maintenanceForm.email} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, email: e.target.value })} className="w-full border p-2 mb-2 rounded" />
                <select name="category" value={maintenanceForm.category} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, category: e.target.value })} className="w-full border p-2 mb-2 rounded">
                  <option value="idraulico">Idraulico</option>
                  <option value="elettricista">Elettricista</option>
                  <option value="pulizie">Pulizie</option>
                  <option value="giardiniere">Giardiniere</option>
                  <option value="generico">Generico</option>
                </select>
                <textarea name="notes" placeholder="Note" value={maintenanceForm.notes} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, notes: e.target.value })} className="w-full border p-2 mb-2 rounded" rows={2} />
                <label className="flex items-center gap-2 mb-4">
                  <input type="checkbox" checked={maintenanceForm.isPreferred} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, isPreferred: e.target.checked })} />
                  Preferito
                </label>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => { setShowMaintenanceForm(false); setEditingMaintenance(null); }} className="px-4 py-2 border rounded">Annulla</button>
                  <button type="submit" disabled={submitting} className="bg-blue-600 text-white px-4 py-2 rounded">Salva</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {maintenanceContacts.length === 0 ? (
          <p className="text-gray-500">Nessun contatto di manutenzione.</p>
        ) : (
          <ul className="space-y-2">
            {maintenanceContacts.map(c => (
              <li key={c.id} className="border p-3 rounded flex justify-between items-center">
                <div>
                  <strong>{c.name}</strong> - {c.phone} - {c.category}
                  {c.isPreferred && <span className="ml-2 text-green-600 text-sm">⭐ Preferito</span>}
                  {c.notes && <div className="text-sm text-gray-500">{c.notes}</div>}
                </div>
                <div className="space-x-2">
                  <button onClick={() => editMaintenance(c)} className="text-blue-600 hover:underline">Modifica</button>
                  <button onClick={() => deleteMaintenance(c.id)} className="text-red-600 hover:underline">Elimina</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* SEZIONE STORICO OSPITI */}
      <div className="border rounded-lg p-4 mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">🏠 Storico Ospiti</h2>
          <button onClick={() => setShowGuestForm(true)} className="bg-blue-600 text-white px-3 py-1 rounded text-sm">
            + Aggiungi soggiorno
          </button>
        </div>

        {showGuestForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-bold mb-4">Nuovo soggiorno</h3>
              <form onSubmit={handleGuestSubmit}>
                <input name="guestName" placeholder="Nome ospite*" value={guestForm.guestName} onChange={(e) => setGuestForm({ ...guestForm, guestName: e.target.value })} className="w-full border p-2 mb-2 rounded" required />
                <input name="guestEmail" placeholder="Email" value={guestForm.guestEmail} onChange={(e) => setGuestForm({ ...guestForm, guestEmail: e.target.value })} className="w-full border p-2 mb-2 rounded" />
                <input name="guestPhone" placeholder="Telefono" value={guestForm.guestPhone} onChange={(e) => setGuestForm({ ...guestForm, guestPhone: e.target.value })} className="w-full border p-2 mb-2 rounded" />
                <input type="date" name="checkInDate" placeholder="Check-in*" value={guestForm.checkInDate} onChange={(e) => setGuestForm({ ...guestForm, checkInDate: e.target.value })} className="w-full border p-2 mb-2 rounded" required />
                <input type="date" name="checkOutDate" placeholder="Check-out*" value={guestForm.checkOutDate} onChange={(e) => setGuestForm({ ...guestForm, checkOutDate: e.target.value })} className="w-full border p-2 mb-2 rounded" required />
                <input name="totalAmount" type="number" step="0.01" placeholder="Importo totale" value={guestForm.totalAmount} onChange={(e) => setGuestForm({ ...guestForm, totalAmount: e.target.value })} className="w-full border p-2 mb-2 rounded" />
                <textarea name="notes" placeholder="Note" value={guestForm.notes} onChange={(e) => setGuestForm({ ...guestForm, notes: e.target.value })} className="w-full border p-2 mb-2 rounded" rows={2} />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowGuestForm(false)} className="px-4 py-2 border rounded">Annulla</button>
                  <button type="submit" disabled={submitting} className="bg-blue-600 text-white px-4 py-2 rounded">Salva</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {guestHistory.length === 0 ? (
          <p className="text-gray-500">Nessun soggiorno registrato.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border">
              <thead className="bg-gray-100">
                <tr>
                  <th className="border p-2">Ospite</th>
                  <th className="border p-2">Check-in</th>
                  <th className="border p-2">Check-out</th>
                  <th className="border p-2">Notti</th>
                  <th className="border p-2">Importo</th>
                  <th className="border p-2">Azioni</th>
                </tr>
              </thead>
              <tbody>
                {guestHistory.map(g => (
                  <tr key={g.id}>
                    <td className="border p-2">{g.guestName}</td>
                    <td className="border p-2">{new Date(g.checkInDate).toLocaleDateString()}</td>
                    <td className="border p-2">{new Date(g.checkOutDate).toLocaleDateString()}</td>
                    <td className="border p-2">{g.nights}</td>
                    <td className="border p-2">{g.totalAmount ? `${g.totalAmount} €` : '-'}</td>
                    <td className="border p-2">
                      <button onClick={() => deleteGuest(g.id)} className="text-red-600 hover:underline text-sm">Elimina</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}