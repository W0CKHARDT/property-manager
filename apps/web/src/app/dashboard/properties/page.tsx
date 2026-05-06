'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../../../lib/api';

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
  const [editingId, setEditingId] = useState<string | null>(null);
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
    try {
      const data = await apiFetch<Property[]>('/properties');
      setProperties(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const openCreateForm = () => {
    setEditingId(null);
    setFormData({
      internalName: '',
      city: '',
      basePrice: '',
      maxGuests: '2',
      bedrooms: '1',
      bathrooms: '1',
    });
    setShowForm(true);
  };

  const openEditForm = (property: Property) => {
    setEditingId(property.id);
    setFormData({
      internalName: property.internalName,
      city: property.city,
      basePrice: property.basePrice.toString(),
      maxGuests: property.maxGuests.toString(),
      bedrooms: property.bedrooms.toString(),
      bathrooms: property.bathrooms.toString(),
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      internalName: formData.internalName.trim(),
      city: formData.city.trim(),
      basePrice: parseFloat(formData.basePrice),
      maxGuests: parseInt(formData.maxGuests, 10),
      bedrooms: parseInt(formData.bedrooms, 10),
      bathrooms: parseInt(formData.bathrooms, 10),
    };

    const url = editingId ? `/properties/${editingId}` : '/properties';
    const method = editingId ? 'PUT' : 'POST';

    try {
      await apiFetch(url, { method, body: JSON.stringify(payload) });
      setShowForm(false);
      fetchProperties();
    } catch (err: any) {
      alert(`Errore: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Eliminare questa proprietà?')) return;
    try {
      await apiFetch(`/properties/${id}`, { method: 'DELETE' });
      fetchProperties();
    } catch (err: any) {
      alert(`Errore: ${err.message}`);
    }
  };

  if (loading) return <div className="p-8">Caricamento...</div>;

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Le mie proprietà</h1>
        <button
          onClick={openCreateForm}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          + Nuova proprietà
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">
              {editingId ? 'Modifica proprietà' : 'Nuova proprietà'}
            </h2>
            <form onSubmit={handleSubmit}>
              <input
                name="internalName"
                placeholder="Nome*"
                value={formData.internalName}
                onChange={handleChange}
                className="w-full border p-2 mb-2 rounded"
                required
              />
              <input
                name="city"
                placeholder="Città*"
                value={formData.city}
                onChange={handleChange}
                className="w-full border p-2 mb-2 rounded"
                required
              />
              <input
                name="basePrice"
                type="number"
                step="0.01"
                placeholder="Prezzo base*"
                value={formData.basePrice}
                onChange={handleChange}
                className="w-full border p-2 mb-2 rounded"
                required
              />
              <input
                name="maxGuests"
                type="number"
                placeholder="Ospiti max"
                value={formData.maxGuests}
                onChange={handleChange}
                className="w-full border p-2 mb-2 rounded"
              />
              <input
                name="bedrooms"
                type="number"
                placeholder="Camere"
                value={formData.bedrooms}
                onChange={handleChange}
                className="w-full border p-2 mb-2 rounded"
              />
              <input
                name="bathrooms"
                type="number"
                placeholder="Bagni"
                value={formData.bathrooms}
                onChange={handleChange}
                className="w-full border p-2 mb-2 rounded"
              />
              <div className="flex justify-end gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 border rounded"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
                >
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
          {properties.map((p) => (
            <li key={p.id} className="border p-4 rounded flex justify-between items-center">
              <div>
                <strong>{p.internalName}</strong> - {p.city} - {p.basePrice}€/notte
              </div>
              <div className="space-x-2">
                <Link href={`/dashboard/properties/${p.id}`} className="text-blue-600 hover:underline">
                  Modifica
                </Link>
                <button
                  onClick={() => handleDelete(p.id)}
                  className="text-red-600 hover:underline"
                >
                  Elimina
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}