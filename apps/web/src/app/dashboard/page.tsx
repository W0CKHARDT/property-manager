'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { apiFetch } from '../../../lib/api';

interface Stats {
  totalProperties: number;
  totalBookings: number;
  activeBookings: number;
  occupancyRate: number;
  monthlyBookings: { month: string; count: number }[];
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch('/properties'),
      apiFetch('/bookings'),
    ]).then(([properties, bookings]) => {
      // Calcola statistiche
      const totalProperties = properties.length;
      const totalBookings = bookings.length;
      const activeBookings = bookings.filter((b: any) => b.status === 'CONFIRMED').length;
      
      // Occupazione (esempio: metti la tua logica)
      const occupancyRate = totalProperties > 0 ? Math.round((activeBookings / (totalProperties * 30)) * 100) : 0;
      
      // Raggruppa prenotazioni per mese
      const monthlyMap = new Map();
      bookings.forEach((b: any) => {
        const date = new Date(b.checkInDate);
        const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
        const monthName = date.toLocaleString('it-IT', { month: 'short' });
        monthlyMap.set(monthKey, {
          month: monthName,
          count: (monthlyMap.get(monthKey)?.count || 0) + 1
        });
      });
      const monthlyBookings = Array.from(monthlyMap.values());
      
      setStats({
        totalProperties,
        totalBookings,
        activeBookings,
        occupancyRate,
        monthlyBookings,
      });
      setLoading(false);
    }).catch(console.error);
  }, []);

  if (loading) return <div className="p-8">Caricamento statistiche...</div>;
  if (!stats) return <div className="p-8">Errore nel caricamento</div>;

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
      
      {/* CARD STATISTICHE */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="text-sm text-blue-600 mb-1">🏠 Proprietà</div>
          <div className="text-3xl font-bold">{stats.totalProperties}</div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="text-sm text-green-600 mb-1">📅 Prenotazioni totali</div>
          <div className="text-3xl font-bold">{stats.totalBookings}</div>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="text-sm text-yellow-600 mb-1">✓ Prenotazioni attive</div>
          <div className="text-3xl font-bold">{stats.activeBookings}</div>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="text-sm text-purple-600 mb-1">📈 Occupazione</div>
          <div className="text-3xl font-bold">{stats.occupancyRate}%</div>
        </div>
      </div>

      {/* GRAFICO PRENOTAZIONI PER MESE */}
      <div className="bg-white border rounded-lg p-4 mb-8">
        <h2 className="text-xl font-semibold mb-4">Prenotazioni per mese</h2>
        {stats.monthlyBookings.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={stats.monthlyBookings}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-gray-500">Nessuna prenotazione ancora</p>
        )}
      </div>

      {/* LINK RAPIDI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link href="/dashboard/properties" className="bg-gray-50 border rounded-lg p-4 hover:bg-gray-100 transition">
          <h3 className="text-lg font-semibold mb-1">🏠 Proprietà</h3>
          <p className="text-sm text-gray-600">Gestisci le tue proprietà</p>
        </Link>
        <Link href="/dashboard/bookings" className="bg-gray-50 border rounded-lg p-4 hover:bg-gray-100 transition">
          <h3 className="text-lg font-semibold mb-1">📅 Prenotazioni</h3>
          <p className="text-sm text-gray-600">Visualizza le prenotazioni</p>
        </Link>
        <Link href="/dashboard/calendar" className="bg-gray-50 border rounded-lg p-4 hover:bg-gray-100 transition">
          <h3 className="text-lg font-semibold mb-1">📆 Calendario</h3>
          <p className="text-sm text-gray-600">Gestisci la disponibilità</p>
        </Link>
        <Link href="/dashboard/integrations" className="bg-gray-50 border rounded-lg p-4 hover:bg-gray-100 transition">
          <h3 className="text-lg font-semibold mb-1">🔌 Integrazioni</h3>
          <p className="text-sm text-gray-600">Connetti Airbnb e Booking</p>
        </Link>
      </div>
    </div>
  );
}