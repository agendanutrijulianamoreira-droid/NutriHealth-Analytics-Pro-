import { useState, useEffect } from 'react';
import { Profile, Patient, Avaliacao } from '../types';
import { 
  Users, Calendar, TrendingUp, Activity, Plus, ArrowRight, UserPlus, Loader2 
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import { auth, db, OperationType, handleFirestoreError } from '../firebase';
import { collection, onSnapshot, query, orderBy, limit, collectionGroup, where } from 'firebase/firestore';

interface DashboardProps {
  profile: Profile;
  onSelectPatient: (id: string) => void;
  setActiveTab: (tab: string, openModal?: boolean) => void;
}

export default function Dashboard({ profile, onSelectPatient, setActiveTab }: DashboardProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [avaliacoesCount, setAvaliacoesCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const patientsPath = `users/${user.uid}/patients`;
    const qPatients = query(collection(db, patientsPath), orderBy('createdAt', 'desc'), limit(5));

    const unsubPatients = onSnapshot(qPatients, (snapshot) => {
      setPatients(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Patient)));
      setLoading(false);
    }, err => handleFirestoreError(err, OperationType.LIST, patientsPath));

    // For total patients count
    const unsubTotalPatients = onSnapshot(collection(db, patientsPath), (snapshot) => {
      // We could use a counter in a real app, but for now this is fine
    }, err => handleFirestoreError(err, OperationType.LIST, patientsPath));

    return () => {
      unsubPatients();
      unsubTotalPatients();
    };
  }, []);

  const stats = [
    { label: 'Total de Pacientes', value: patients.length, icon: Users, color: 'bg-blue-500' },
    { label: 'Consultas este Mês', value: 12, icon: Calendar, color: 'bg-emerald-500' },
    { label: 'Taxa de Evolução', value: '85%', icon: TrendingUp, color: 'bg-purple-500' },
    { label: 'Atendimentos Hoje', value: 4, icon: Activity, color: 'bg-orange-500' },
  ];

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20">
      <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-4" />
      <p className="text-slate-500 font-medium">Carregando dashboard...</p>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-display font-bold text-slate-900">
            Olá, {profile.nome.split(' ')[0]}! 👋
          </h1>
          <p className="text-slate-500 mt-1">Bem-vinda de volta ao seu consultório digital.</p>
        </div>
        <button 
          onClick={() => setActiveTab('pacientes', true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-200"
        >
          <UserPlus className="w-5 h-5" /> Novo Paciente
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-all group">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-2xl ${stat.color} text-white shadow-lg`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">+12%</span>
            </div>
            <h3 className="text-slate-500 text-sm font-medium">{stat.label}</h3>
            <p className="text-3xl font-display font-bold text-slate-900 mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Patients */}
        <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-xl font-display font-bold text-slate-900">Pacientes Recentes</h2>
            <button 
              onClick={() => setActiveTab('pacientes', false)}
              className="text-emerald-600 font-bold text-sm hover:underline"
            >
              Ver todos
            </button>
          </div>
          <div className="divide-y divide-slate-50">
            {patients.slice(0, 5).map(patient => (
              <div 
                key={patient.id} 
                className="p-4 hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between group"
                onClick={() => onSelectPatient(patient.id)}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white font-bold text-lg shadow-md">
                    {patient.nome.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">{patient.nome}</h4>
                    <p className="text-xs text-slate-500">{patient.sexo === 'F' ? 'Feminino' : 'Masculino'} • {patient.telefone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right hidden sm:block">
                    <p className="text-xs text-slate-400">Última avaliação</p>
                    <p className="text-sm font-medium text-slate-700">15 Mar 2024</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-emerald-500 transition-colors" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Chart */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-xl font-display font-bold text-slate-900 mb-6">Evolução Geral</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[
                { name: 'Jan', value: 400 },
                { name: 'Fev', value: 300 },
                { name: 'Mar', value: 600 },
                { name: 'Abr', value: 800 },
              ]}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={profile.tema.primary} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={profile.tema.primary} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Area type="monotone" dataKey="value" stroke={profile.tema.primary} strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-6 p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
            <p className="text-sm text-emerald-800 font-medium">
              Sua produtividade aumentou 25% em relação ao mês passado! Continue assim.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
