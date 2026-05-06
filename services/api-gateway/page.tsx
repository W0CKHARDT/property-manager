'use client';

import { useEffect, useState } from 'react';

interface Property {
  id: string;
  internalName: string;
  city: string;
  basePrice: number;
  maxGuests: number;
  bedrooms: number;
  bathrooms: number;
}

export default function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    internalName: '',
    city: '',
    basePrice: '',
    maxGuests: '2',
    bedrooms: '1',
    bathrooms: '1',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchProperties = async () => {
    const token = localStorage.getItem('accessToken');
    const res = await fetch('http://localhost:4000/api/properties', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setProperties(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchProperties();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const token = localStorage.getItem('accessToken');
    const res = await fetch('http://localhost:4000/api/properties', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        internalName: formData.internalName,
        city: formData.city,
        basePrice: parseFloat(formData.basePrice),
        maxGuests: parseInt(formData.maxGuests),
        bedrooms: parseInt(formData.bedrooms),
        bathrooms: parseInt(formData.bathrooms),
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setFormData({
        internalName: '',
        city: '',
        basePrice: '',
        maxGuests: '2',
        bedrooms: '1',
        bathrooms: '1',
      });
      fetchProperties(); // ricarica la lista
    } else {
      alert('Errore nella creazione');
    }
    setSubmitting(false);
  };

  if (loading) return <div className="p-8">Caricamento...</div>;

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Le mie proprietà</h1>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          + Nuova proprietà
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Nuova proprietà</h2>
            <form onSubmit={handleSubmit}>
              <input name="internalName" placeholder="Nome*" value={formData.internalName} onChange={handleChange} className="w-full border p-2 mb-2 rounded" required />
              <input name="city" placeholder="Città*" value={formData.city} onChange={handleChange} className="w-full border p-2 mb-2 rounded" required />
              <input name="basePrice" type="number" placeholder="Prezzo base*" value={formData.basePrice} onChange={handleChange} className="w-full border p-2 mb-2 rounded" required />
              <input name="maxGuests" type="number" placeholder="Ospiti max" value={formData.maxGuests} onChange={handleChange} className="w-full border p-2 mb-2 rounded" />
              <input name="bedrooms" type="number" placeholder="Camere" value={formData.bedrooms} onChange={handleChange} className="w-full border p-2 mb-2 rounded" />
              <input name="bathrooms" type="number" placeholder="Bagni" value={formData.bathrooms} onChange={handleChange} className="w-full border p-2 mb-2 rounded" />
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

      {properties.length === 0 ? (
        <p>Nessuna proprietà. Inizia a crearne una!</p>
      ) : (
        <ul className="space-y-2">
          {properties.map(p => (
            <li key={p.id} className="border p-4 rounded">
              <strong>{p.internalName}</strong> - {p.city} - {p.basePrice}€/notte
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}