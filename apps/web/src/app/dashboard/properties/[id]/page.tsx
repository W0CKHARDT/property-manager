'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '../../../../../lib/api';

interface Property {
  id: string;
  internalName: string;
  city: string;
  basePrice: number;
  maxGuests: number;
  bedrooms: number;
  bathrooms: number;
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
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  totalAmount?: number;
}

export default function PropertyDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [icalUrl, setIcalUrl] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [maintenanceContacts, setMaintenanceContacts] = useState<MaintenanceContact[]>([]);
  const [guestHistory, setGuestHistory] = useState<GuestHistory[]>([]);
  const [showMaintenanceForm, setShowMaintenanceForm] = useState(false);
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [editingMaintenance, setEditingMaintenance] = useState<MaintenanceContact | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form dati per modifica proprietà
  const [editForm, setEditForm] = useState({
    internalName: '',
    city: '',
    basePrice: '',
    maxGuests: '2',
    bedrooms: '1',
    bathrooms: '1',
  });

  // Form dati per manutenzione
  const [maintenanceForm, setMaintenanceForm] = useState({
    name: '',
    phone: '',
    email: '',
    category: 'generico',
    notes: '',
    isPreferred: false,
  });

  // Form dati per ospiti
  const [guestForm, setGuestForm] = useState({
    guestName: '',
    checkInDate: '',
    checkOutDate: '',
    totalAmount: '',
  });

  // Carica i dati della proprietà
  useEffect(() => {
    if (id) {
      apiFetch(`/properties/${id}`).then(data => {
        setProperty(data);
        setEditForm({
          internalName: data.internalName,
          city: data.city,
          basePrice: data.basePrice.toString(),
          maxGuests: data.maxGuests.toString(),
          bedrooms: data.bedrooms.toString(),
          bathrooms: data.bathrooms.toString(),
        });
        setIcalUrl(data.icalUrl || '');
        setLoading(false);
      }).catch(console.error);
      loadMaintenance();
      loadGuests();
    }
  }, [id]);

  const loadMaintenance = async () => {
    try {
      const data = await apiFetch(`/maintenance/${id}`);
      setMaintenanceContacts(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadGuests = async () => {
    try {
      const data = await apiFetch(`/guests/${id}`);
      setGuestHistory(data);
    } catch (err) {
      console.error(err);
    }
  };

  // Salva modifiche proprietà
  const handleSaveProperty = async () => {
    setSubmitting(true);
    try {
      await apiFetch(`/properties/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          internalName: editForm.internalName,
          city: editForm.city,
          basePrice: parseFloat(editForm.basePrice),
          maxGuests: parseInt(editForm.maxGuests),
          bedrooms: parseInt(editForm.bedrooms),
          bathrooms: parseFloat(editForm.bathrooms),
        }),
      });
      setEditing(false);
      // Ricarica i dati
      const updated = await apiFetch(`/properties/${id}`);
      setProperty(updated);
      alert('Proprietà aggiornata!');
    } catch (err) {
      alert('Errore durante il salvataggio');
    } finally {
      setSubmitting(false);
    }
  };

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
    alert('Sincronizzazione avviata!');
    setSyncing(false);
  };
  {/* SEZIONE ESPORTAZIONE CALENDARIO */}
<div className="border rounded-lg p-4 mt-4 bg-blue-50">
  <h2 className="text-xl font-semibold mb-2">📤 Esporta Calendario</h2>
  <p className="text-sm mb-2">Copia questo link e incollalo in Airbnb o Booking.com (sezione "Importa calendario"):</p>
  <code className="block bg-gray-100 p-2 rounded text-sm break-all">
    {`http://localhost:4000/api/export/calendar/${id}.ics`}
  </code>
</div>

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
      await apiFetch('/maintenance', { method: 'POST', body: JSON.stringify(payload) });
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

  // Gestione storico ospiti
  const handleGuestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await apiFetch('/guests', {
      method: 'POST',
      body: JSON.stringify({ ...guestForm, propertyId: id }),
    });
    setShowGuestForm(false);
    setGuestForm({ guestName: '', checkInDate: '', checkOutDate: '', totalAmount: '' });
    loadGuests();
    setSubmitting(false);
  };

  const deleteGuest = async (guestId: string) => {
    if (!confirm('Eliminare questo soggiorno?')) return;
    await apiFetch(`/guests/${guestId}`, { method: 'DELETE' });
    loadGuests();
  };

  if (loading) return <div className="p-8">Caricamento...</div>;
  if (!property) return <div className="p-8">Proprietà non trovata</div>;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Dettaglio Proprietà</h1>
        <div className="space-x-2">
          {!editing ? (
            <button onClick={() => setEditing(true)} className="bg-blue-600 text-white px-4 py-2 rounded">
              Modifica Proprietà
            </button>
          ) : (
            <>
              <button onClick={handleSaveProperty} disabled={submitting} className="bg-green-600 text-white px-4 py-2 rounded">
                {submitting ? 'Salvataggio...' : 'Salva Modifiche'}
              </button>
              <button onClick={() => setEditing(false)} className="bg-gray-400 text-white px-4 py-2 rounded">
                Annulla
              </button>
            </>
          )}
          <button onClick={() => router.push('/dashboard/properties')} className="bg-gray-500 text-white px-4 py-2 rounded">
            ← Torna alla lista
          </button>
        </div>
      </div>

      {/* SEZIONE DATI PROPRIETÀ - MODIFICA */}
      {editing ? (
        <div className="border rounded-lg p-4 mb-8">
          <h2 className="text-xl font-semibold mb-4">Modifica Proprietà</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nome</label>
              <input type="text" className="w-full border p-2 rounded" value={editForm.internalName} onChange={e => setEditForm({...editForm, internalName: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Città</label>
              <input type="text" className="w-full border p-2 rounded" value={editForm.city} onChange={e => setEditForm({...editForm, city: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Prezzo base (€)</label>
              <input type="number" step="0.01" className="w-full border p-2 rounded" value={editForm.basePrice} onChange={e => setEditForm({...editForm, basePrice: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ospiti max</label>
              <input type="number" className="w-full border p-2 rounded" value={editForm.maxGuests} onChange={e => setEditForm({...editForm, maxGuests: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Camere</label>
              <input type="number" className="w-full border p-2 rounded" value={editForm.bedrooms} onChange={e => setEditForm({...editForm, bedrooms: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Bagni</label>
              <input type="number" step="0.5" className="w-full border p-2 rounded" value={editForm.bathrooms} onChange={e => setEditForm({...editForm, bathrooms: e.target.value})} />
            </div>
          </div>
        </div>
      ) : (
        <div className="border rounded-lg p-4 mb-8 bg-gray-50">
          <h2 className="text-xl font-semibold mb-4">Dati Proprietà</h2>
          <p><strong>Nome:</strong> {property.internalName}</p>
          <p><strong>Città:</strong> {property.city}</p>
          <p><strong>Prezzo:</strong> {property.basePrice}€/notte</p>
          <p><strong>Ospiti max:</strong> {property.maxGuests}</p>
          <p><strong>Camere:</strong> {property.bedrooms}</p>
          <p><strong>Bagni:</strong> {property.bathrooms}</p>
        </div>
      )}

      {/* SEZIONE iCal */}
      <div className="border rounded-lg p-4 mb-8">
        <h2 className="text-xl font-semibold mb-4">Sincronizzazione Calendario (iCal)</h2>
        <input
          type="text"
          className="w-full border p-2 rounded mb-2"
          placeholder="URL iCal di Airbnb/Booking"
          value={icalUrl}
          onChange={(e) => setIcalUrl(e.target.value)}
        />
        <div className="flex gap-2">
          <button onClick={saveIcalUrl} className="bg-blue-600 text-white px-4 py-2 rounded">Salva URL</button>
          {property.icalUrl && (
            <button onClick={syncNow} disabled={syncing} className="bg-green-600 text-white px-4 py-2 rounded">
              {syncing ? 'Sincronizzazione...' : 'Sincronizza Ora'}
            </button>
          )}
        </div>
        <p className="text-sm text-gray-500 mt-2">Incolla il link iCal che trovi su Airbnb/Booking. La sincronizzazione importerà le date occupate nel tuo calendario.</p>
      </div>

      {/* SEZIONE CONTATTI MANUTENZIONE */}
      <div className="border rounded-lg p-4 mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">📞 Contatti Manutenzione</h2>
          <button onClick={() => setShowMaintenanceForm(true)} className="bg-blue-600 text-white px-3 py-1 rounded text-sm">
            + Aggiungi
          </button>
        </div>
        {maintenanceContacts.length === 0 ? (
          <p className="text-gray-500">Nessun contatto di manutenzione.</p>
        ) : (
          <ul className="space-y-2">
            {maintenanceContacts.map(c => (
              <li key={c.id} className="border p-3 rounded">
                <div className="flex justify-between">
                  <div>
                    <strong>{c.name}</strong> - {c.phone} - {c.category}
                    {c.isPreferred && <span className="ml-2 text-green-600 text-sm">⭐ Preferito</span>}
                    {c.notes && <div className="text-sm text-gray-500 mt-1">{c.notes}</div>}
                  </div>
                  <div className="space-x-2">
                    <button onClick={() => { setEditingMaintenance(c); setMaintenanceForm({ name: c.name, phone: c.phone, email: c.email || '', category: c.category, notes: c.notes || '', isPreferred: c.isPreferred }); setShowMaintenanceForm(true); }} className="text-blue-600 hover:underline">Modifica</button>
                    <button onClick={() => deleteMaintenance(c.id)} className="text-red-600 hover:underline">Elimina</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* SEZIONE STORICO OSPITI */}
      <div className="border rounded-lg p-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">🏠 Storico Ospiti</h2>
          <button onClick={() => setShowGuestForm(true)} className="bg-blue-600 text-white px-3 py-1 rounded text-sm">
            + Aggiungi soggiorno
          </button>
        </div>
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
                  <th className="border p-2"></th>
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
                      <button onClick={() => deleteGuest(g.id)} className="text-red-600 hover:underline">Elimina</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODALE MANUTENZIONE */}
      {showMaintenanceForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">{editingMaintenance ? 'Modifica contatto' : 'Nuovo contatto'}</h3>
            <form onSubmit={handleMaintenanceSubmit}>
              <input placeholder="Nome*" value={maintenanceForm.name} onChange={e => setMaintenanceForm({...maintenanceForm, name: e.target.value})} className="w-full border p-2 mb-2 rounded" required />
              <input placeholder="Telefono*" value={maintenanceForm.phone} onChange={e => setMaintenanceForm({...maintenanceForm, phone: e.target.value})} className="w-full border p-2 mb-2 rounded" required />
              <input placeholder="Email" value={maintenanceForm.email} onChange={e => setMaintenanceForm({...maintenanceForm, email: e.target.value})} className="w-full border p-2 mb-2 rounded" />
              <select value={maintenanceForm.category} onChange={e => setMaintenanceForm({...maintenanceForm, category: e.target.value})} className="w-full border p-2 mb-2 rounded">
                <option value="idraulico">Idraulico</option>
                <option value="elettricista">Elettricista</option>
                <option value="pulizie">Pulizie</option>
                <option value="giardiniere">Giardiniere</option>
                <option value="generico">Generico</option>
              </select>
              <textarea placeholder="Note" value={maintenanceForm.notes} onChange={e => setMaintenanceForm({...maintenanceForm, notes: e.target.value})} className="w-full border p-2 mb-2 rounded" rows={2} />
              <label className="flex items-center gap-2 mb-4">
                <input type="checkbox" checked={maintenanceForm.isPreferred} onChange={e => setMaintenanceForm({...maintenanceForm, isPreferred: e.target.checked})} />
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

      {/* MODALE OSPITI */}
      {showGuestForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">Nuovo soggiorno</h3>
            <form onSubmit={handleGuestSubmit}>
              <input placeholder="Nome ospite*" value={guestForm.guestName} onChange={e => setGuestForm({...guestForm, guestName: e.target.value})} className="w-full border p-2 mb-2 rounded" required />
              <input type="date" placeholder="Check-in*" value={guestForm.checkInDate} onChange={e => setGuestForm({...guestForm, checkInDate: e.target.value})} className="w-full border p-2 mb-2 rounded" required />
              <input type="date" placeholder="Check-out*" value={guestForm.checkOutDate} onChange={e => setGuestForm({...guestForm, checkOutDate: e.target.value})} className="w-full border p-2 mb-2 rounded" required />
              <input type="number" step="0.01" placeholder="Importo totale" value={guestForm.totalAmount} onChange={e => setGuestForm({...guestForm, totalAmount: e.target.value})} className="w-full border p-2 mb-2 rounded" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowGuestForm(false)} className="px-4 py-2 border rounded">Annulla</button>
                <button type="submit" disabled={submitting} className="bg-blue-600 text-white px-4 py-2 rounded">Salva</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}