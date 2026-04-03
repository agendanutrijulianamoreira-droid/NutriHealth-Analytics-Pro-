import { useState, useEffect } from 'react';
import { Patient, Avaliacao, Exame, Anamnese, FormResponse, Parecer, CustomForm, MenuPlan } from '../types';
import { 
  ArrowLeft, TrendingUp, Activity, PieChart, FileText, Beaker, ClipboardList, 
  Plus, Calendar, ChevronRight, FileDown, Sparkles, Loader2, Apple, X 
} from 'lucide-react';
import MealPlanner from './MealPlanner';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend
} from 'recharts';
import { auth, db, OperationType, handleFirestoreError } from '../firebase';
import { collection, onSnapshot, addDoc, query, orderBy, doc, getDoc } from 'firebase/firestore';

interface PatientDetailProps {
  patientId: string;
  onBack: () => void;
  onStartAI: (id: string) => void;
}

export default function PatientDetail({ patientId, onBack, onStartAI }: PatientDetailProps) {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [activeTab, setActiveTab] = useState('evolucao');
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([]);
  const [exames, setExames] = useState<Exame[]>([]);
  const [anamneses, setAnamneses] = useState<Anamnese[]>([]);
  const [pareceres, setPareceres] = useState<Parecer[]>([]);
  const [cardapios, setCardapios] = useState<MenuPlan[]>([]);
  const [customForms, setCustomForms] = useState<CustomForm[]>([]);
  const [formResponses, setFormResponses] = useState<FormResponse[]>([]);
  const [isAddingAvaliacao, setIsAddingAvaliacao] = useState(false);
  const [selectedMenuForView, setSelectedMenuForView] = useState<MenuPlan | null>(null);
  const [isFillingForm, setIsFillingForm] = useState(false);
  const [selectedFormTemplate, setSelectedFormTemplate] = useState<CustomForm | null>(null);
  const [currentFormResponse, setCurrentFormResponse] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newAvaliacao, setNewAvaliacao] = useState<Partial<Avaliacao>>({
    data: new Date().toISOString().split('T')[0],
    peso: 0,
    altura: 0,
    percentualGordura: 0,
    percentualMassaMuscular: 0,
    aguaCorporalTotal: 0,
    minerais: 0,
    proteina: 0,
    gorduraVisceral: 0,
    idadeMetabolica: 0,
    taxaMetabolicaBasal: 0
  });

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    setLoading(true);

    // Fetch Patient Info
    const patientRef = doc(db, `users/${user.uid}/patients`, patientId);
    getDoc(patientRef).then((docSnap) => {
      if (docSnap.exists()) {
        setPatient({ id: docSnap.id, ...docSnap.data() } as Patient);
      }
    }).catch(err => handleFirestoreError(err, OperationType.GET, patientRef.path));

    // Listen to Avaliacoes
    const avaliacoesPath = `users/${user.uid}/patients/${patientId}/avaliacoes`;
    const qAvaliacoes = query(collection(db, avaliacoesPath), orderBy('data', 'asc'));
    const unsubAvaliacoes = onSnapshot(qAvaliacoes, (snapshot) => {
      setAvaliacoes(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Avaliacao)));
      setLoading(false);
    }, err => handleFirestoreError(err, OperationType.LIST, avaliacoesPath));

    // Listen to Exames
    const examesPath = `users/${user.uid}/patients/${patientId}/exames`;
    const qExames = query(collection(db, examesPath), orderBy('data', 'desc'));
    const unsubExames = onSnapshot(qExames, (snapshot) => {
      setExames(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Exame)));
    }, err => handleFirestoreError(err, OperationType.LIST, examesPath));

    // Listen to Form Responses
    const responsesPath = `users/${user.uid}/patients/${patientId}/formResponses`;
    const qResponses = query(collection(db, responsesPath), orderBy('data', 'desc'));
    const unsubResponses = onSnapshot(qResponses, (snapshot) => {
      setFormResponses(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FormResponse)));
    }, err => handleFirestoreError(err, OperationType.LIST, responsesPath));

    // Listen to Cardapios
    const cardapiosPath = `users/${user.uid}/patients/${patientId}/cardapios`;
    const unsubCardapios = onSnapshot(collection(db, cardapiosPath), (snapshot) => {
      setCardapios(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as MenuPlan)));
    }, err => handleFirestoreError(err, OperationType.LIST, cardapiosPath));

    // Listen to Custom Forms (Global for user)
    const formsPath = `users/${user.uid}/customForms`;
    const unsubForms = onSnapshot(collection(db, formsPath), (snapshot) => {
      setCustomForms(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as CustomForm)));
    }, err => handleFirestoreError(err, OperationType.LIST, formsPath));

    return () => {
      unsubAvaliacoes();
      unsubExames();
      unsubResponses();
      unsubCardapios();
      unsubForms();
    };
  }, [patientId]);

  const handleSaveAvaliacao = async () => {
    const user = auth.currentUser;
    if (!user) return;

    setSaving(true);
    const imc = Number((newAvaliacao.peso! / (newAvaliacao.altura! * newAvaliacao.altura!)).toFixed(2));
    let classificacao = 'Normal';
    if (imc < 18.5) classificacao = 'Abaixo do peso';
    else if (imc >= 25 && imc < 30) classificacao = 'Sobrepeso';
    else if (imc >= 30) classificacao = 'Obesidade';

    const path = `users/${user.uid}/patients/${patientId}/avaliacoes`;
    try {
      const avaliacaoData = {
        ...newAvaliacao,
        pacienteId: patientId,
        imc,
        classificacaoIMC: classificacao
      };
      await addDoc(collection(db, path), avaliacaoData);
      setIsAddingAvaliacao(false);
      alert('Avaliação salva com sucesso!');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFormResponse = async () => {
    if (!selectedFormTemplate) return;
    const user = auth.currentUser;
    if (!user) return;

    setSaving(true);
    const path = `users/${user.uid}/patients/${patientId}/formResponses`;
    try {
      const response = {
        pacienteId: patientId,
        formId: selectedFormTemplate.id,
        data: new Date().toISOString(),
        respostas: currentFormResponse
      };
      await addDoc(collection(db, path), response);
      setIsFillingForm(false);
      setSelectedFormTemplate(null);
      setCurrentFormResponse({});
      alert('Formulário salvo com sucesso!');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !patient) return (
    <div className="flex flex-col items-center justify-center py-20">
      <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-4" />
      <p className="text-slate-500 font-medium">Carregando ficha do paciente...</p>
    </div>
  );

  if (!patient) return <div>Paciente não encontrado.</div>;

  const lastAvaliacao = avaliacoes[avaliacoes.length - 1];
  const prevAvaliacao = avaliacoes[avaliacoes.length - 2];

  const calculateDelta = (current: number | undefined, prev: number | undefined) => {
    if (current === undefined || prev === undefined) return null;
    const delta = current - prev;
    return (
      <span className={`text-xs font-bold flex items-center gap-0.5 ${delta > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
        {delta > 0 ? '↑' : '↓'} {Math.abs(delta).toFixed(1)}
      </span>
    );
  };

  const tabs = [
    { id: 'evolucao', label: 'Evolução', icon: TrendingUp },
    { id: 'avaliacoes', label: 'Avaliações', icon: Activity },
    { id: 'composicao', label: 'Composição', icon: PieChart },
    { id: 'anamneses', label: 'Anamneses', icon: FileText },
    { id: 'exames', label: 'Exames', icon: Beaker },
    { id: 'cardapios', label: 'Cardápios', icon: Apple },
    { id: 'formularios', label: 'Formulários', icon: ClipboardList },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <button 
            onClick={onBack}
            className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white font-bold text-3xl shadow-xl">
              {patient.nome.charAt(0)}
            </div>
            <div>
              <h1 className="text-3xl font-display font-bold text-slate-900">{patient.nome}</h1>
              <p className="text-slate-500">{patient.sexo === 'F' ? 'Feminino' : 'Masculino'} • {new Date().getFullYear() - new Date(patient.dataNascimento).getFullYear()} anos</p>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => onStartAI(patientId)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-200"
          >
            <Sparkles className="w-5 h-5" /> Parecer IA
          </button>
          <button 
            onClick={() => setIsAddingAvaliacao(true)}
            className="bg-white border border-slate-200 text-slate-600 px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-slate-50 transition-all shadow-sm"
          >
            <Plus className="w-5 h-5" /> Nova Avaliação
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Peso Atual</p>
          <div className="flex items-end gap-2">
            <span className="text-2xl font-display font-bold text-slate-900">{lastAvaliacao?.peso || '--'} kg</span>
            {calculateDelta(lastAvaliacao?.peso, prevAvaliacao?.peso)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">IMC</p>
          <div className="flex items-end gap-2">
            <span className="text-2xl font-display font-bold text-slate-900">{lastAvaliacao?.imc || '--'}</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-emerald-50 text-emerald-600 rounded-md">Normal</span>
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">% Gordura</p>
          <div className="flex items-end gap-2">
            <span className="text-2xl font-display font-bold text-slate-900">{lastAvaliacao?.percentualGordura || '--'}%</span>
            {calculateDelta(lastAvaliacao?.percentualGordura, prevAvaliacao?.percentualGordura)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Massa Muscular</p>
          <div className="flex items-end gap-2">
            <span className="text-2xl font-display font-bold text-slate-900">{lastAvaliacao?.percentualMassaMuscular || '--'}%</span>
            {calculateDelta(lastAvaliacao?.percentualMassaMuscular, prevAvaliacao?.percentualMassaMuscular)}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="flex border-b border-slate-100 overflow-x-auto no-scrollbar">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-4 font-bold text-sm transition-all whitespace-nowrap border-b-2 ${
                activeTab === tab.id 
                  ? 'border-emerald-500 text-emerald-600 bg-emerald-50/30' 
                  : 'border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-8">
          {activeTab === 'evolucao' && (
            <div className="space-y-8">
              <div className="h-80">
                <h3 className="text-lg font-display font-bold text-slate-900 mb-4">Evolução de Peso e IMC</h3>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={avaliacoes}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="data" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                    <Tooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                    <Line type="monotone" dataKey="peso" stroke="#059669" strokeWidth={3} dot={{r: 6, fill: '#059669', strokeWidth: 2, stroke: '#fff'}} activeDot={{r: 8}} />
                    <Line type="monotone" dataKey="imc" stroke="#0284c7" strokeWidth={3} dot={{r: 6, fill: '#0284c7', strokeWidth: 2, stroke: '#fff'}} activeDot={{r: 8}} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === 'composicao' && (
            <div className="flex flex-col md:flex-row items-center justify-center gap-12">
              <div className="w-full max-w-md h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={[
                    { subject: 'Gordura', A: lastAvaliacao?.percentualGordura || 0, fullMark: 50 },
                    { subject: 'Músculo', A: lastAvaliacao?.percentualMassaMuscular || 0, fullMark: 50 },
                    { subject: 'Água', A: lastAvaliacao?.aguaCorporalTotal || 0, fullMark: 100 },
                    { subject: 'Minerais', A: lastAvaliacao?.minerais || 0, fullMark: 10 },
                    { subject: 'Proteína', A: lastAvaliacao?.proteina || 0, fullMark: 20 },
                  ]}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="subject" tick={{fill: '#64748b', fontSize: 12}} />
                    <Radar name="Atual" dataKey="A" stroke="#059669" fill="#059669" fillOpacity={0.5} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-1 gap-4 w-full max-w-xs">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase mb-1">Gordura Visceral</p>
                  <p className="text-xl font-display font-bold text-slate-900">{lastAvaliacao?.gorduraVisceral || '--'}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase mb-1">Idade Metabólica</p>
                  <p className="text-xl font-display font-bold text-slate-900">{lastAvaliacao?.idadeMetabolica || '--'} anos</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase mb-1">Taxa Metabólica Basal</p>
                  <p className="text-xl font-display font-bold text-slate-900">{lastAvaliacao?.taxaMetabolicaBasal || '--'} kcal</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'avaliacoes' && (
            <div className="space-y-4">
              {avaliacoes.slice().reverse().map(av => (
                <div key={av.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between hover:bg-slate-100 transition-all cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-white rounded-xl shadow-sm">
                      <Calendar className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">{new Date(av.data).toLocaleDateString('pt-BR')}</h4>
                      <p className="text-xs text-slate-500">{av.peso}kg • IMC {av.imc}</p>
                    </div>
                  </div>
                  <button className="p-2 text-slate-400 group-hover:text-emerald-600 transition-colors">
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'exames' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                    <th className="pb-4">Data</th>
                    <th className="pb-4">Exame</th>
                    <th className="pb-4">Resultado</th>
                    <th className="pb-4">Referência</th>
                    <th className="pb-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {exames.map(ex => (
                    <tr key={ex.id} className="text-sm">
                      <td className="py-4 text-slate-500">{new Date(ex.data).toLocaleDateString('pt-BR')}</td>
                      <td className="py-4 font-bold text-slate-900">{ex.nomeExame}</td>
                      <td className="py-4 text-slate-700">{ex.resultado} {ex.unidade}</td>
                      <td className="py-4 text-slate-500">{ex.valorReferencia}</td>
                      <td className="py-4">
                        <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${
                          ex.status === 'normal' ? 'bg-emerald-50 text-emerald-600' :
                          ex.status === 'alterado' ? 'bg-orange-50 text-orange-600' :
                          'bg-red-50 text-red-600'
                        }`}>
                          {ex.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'cardapios' && (
            <div className="space-y-4">
              {cardapios.length > 0 ? (
                cardapios.map(card => (
                  <div 
                    key={card.id} 
                    onClick={() => setSelectedMenuForView(card)}
                    className="p-6 bg-emerald-50/50 rounded-3xl border border-emerald-100/50 hover:bg-white hover:shadow-md transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="p-3 bg-white rounded-2xl shadow-sm text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all">
                        <Apple className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-bold text-slate-400 uppercase">{new Date(card.data).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <h4 className="font-display font-bold text-slate-900">{card.titulo}</h4>
                    <p className="text-xs text-slate-500 mt-1">{card.refeicoes.length} refeições planejadas</p>
                  </div>
                ))
              ) : (
                <div className="p-12 border-2 border-dashed border-slate-100 rounded-3xl flex flex-col items-center justify-center text-slate-400 gap-2">
                  <Apple className="w-8 h-8 opacity-20" />
                  <p className="text-sm font-medium">Nenhum cardápio gerado ainda.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'formularios' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-display font-bold text-slate-900">Formulários e Anamneses</h3>
                <div className="relative group">
                  <button className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all">
                    <Plus className="w-4 h-4" /> Novo Formulário
                  </button>
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 hidden group-hover:block z-20">
                    {customForms.length > 0 ? (
                      customForms.map(form => (
                        <button 
                          key={form.id}
                          onClick={() => {
                            setSelectedFormTemplate(form);
                            setIsFillingForm(true);
                          }}
                          className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                        >
                          {form.nome}
                        </button>
                      ))
                    ) : (
                      <p className="px-4 py-2 text-xs text-slate-400">Nenhum modelo criado.</p>
                    )}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {formResponses.length > 0 ? (
                  formResponses.map(resp => {
                    const template = customForms.find(f => f.id === resp.formId);
                    return (
                      <div key={resp.id} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 hover:bg-white hover:shadow-md transition-all cursor-pointer group">
                        <div className="flex items-center justify-between mb-4">
                          <div className="p-3 bg-white rounded-2xl shadow-sm text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all">
                            <ClipboardList className="w-6 h-6" />
                          </div>
                          <span className="text-xs font-bold text-slate-400 uppercase">{new Date(resp.data).toLocaleDateString('pt-BR')}</span>
                        </div>
                        <h4 className="font-display font-bold text-slate-900">{template?.nome || 'Formulário Removido'}</h4>
                        <p className="text-xs text-slate-500 mt-1">{Object.keys(resp.respostas).length} respostas</p>
                      </div>
                    );
                  })
                ) : (
                  <div className="col-span-full p-12 border-2 border-dashed border-slate-100 rounded-3xl flex flex-col items-center justify-center text-slate-400 gap-2">
                    <ClipboardList className="w-8 h-8 opacity-20" />
                    <p className="text-sm font-medium">Nenhum formulário preenchido ainda.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Nova Avaliação */}
      {isAddingAvaliacao && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="text-2xl font-display font-bold text-slate-900">Nova Avaliação Antropométrica</h2>
              <button onClick={() => setIsAddingAvaliacao(false)} className="text-slate-400 hover:text-slate-600">
                <Plus className="w-6 h-6 rotate-45" />
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Data</label>
                  <input 
                    type="date" 
                    value={newAvaliacao.data}
                    onChange={e => setNewAvaliacao({...newAvaliacao, data: e.target.value})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Peso (kg)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    value={newAvaliacao.peso}
                    onChange={e => setNewAvaliacao({...newAvaliacao, peso: Number(e.target.value)})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Altura (m)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    value={newAvaliacao.altura}
                    onChange={e => setNewAvaliacao({...newAvaliacao, altura: Number(e.target.value)})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">% Gordura</label>
                  <input 
                    type="number" 
                    step="0.1"
                    value={newAvaliacao.percentualGordura}
                    onChange={e => setNewAvaliacao({...newAvaliacao, percentualGordura: Number(e.target.value)})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">% Massa Muscular</label>
                  <input 
                    type="number" 
                    step="0.1"
                    value={newAvaliacao.percentualMassaMuscular}
                    onChange={e => setNewAvaliacao({...newAvaliacao, percentualMassaMuscular: Number(e.target.value)})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Gordura Visceral</label>
                  <input 
                    type="number" 
                    value={newAvaliacao.gorduraVisceral}
                    onChange={e => setNewAvaliacao({...newAvaliacao, gorduraVisceral: Number(e.target.value)})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
                <button 
                  onClick={() => setIsAddingAvaliacao(false)}
                  className="px-6 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-2xl transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleSaveAvaliacao}
                  disabled={saving}
                  className="px-8 py-3 bg-emerald-600 text-white font-bold rounded-2xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Salvar Avaliação'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Preencher Formulário */}
      {isFillingForm && selectedFormTemplate && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-2xl font-display font-bold text-slate-900">{selectedFormTemplate.nome}</h2>
                <p className="text-sm text-slate-500">{selectedFormTemplate.descricao}</p>
              </div>
              <button onClick={() => setIsFillingForm(false)} className="text-slate-400 hover:text-slate-600">
                <Plus className="w-6 h-6 rotate-45" />
              </button>
            </div>
            <div className="p-8 space-y-8">
              {selectedFormTemplate.campos.map(field => (
                <div key={field.id} className="space-y-3">
                  <label className="block text-sm font-bold text-slate-700">
                    {field.label} {field.required && <span className="text-red-500">*</span>}
                  </label>
                  
                  {field.type === 'text' && (
                    <input 
                      type="text"
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500"
                      onChange={e => setCurrentFormResponse({...currentFormResponse, [field.id]: e.target.value})}
                    />
                  )}

                  {field.type === 'textarea' && (
                    <textarea 
                      className="w-full h-32 p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                      onChange={e => setCurrentFormResponse({...currentFormResponse, [field.id]: e.target.value})}
                    />
                  )}

                  {field.type === 'number' && (
                    <input 
                      type="number"
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500"
                      onChange={e => setCurrentFormResponse({...currentFormResponse, [field.id]: e.target.value})}
                    />
                  )}

                  {field.type === 'select' && (
                    <select 
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500"
                      onChange={e => setCurrentFormResponse({...currentFormResponse, [field.id]: e.target.value})}
                    >
                      <option value="">Selecione...</option>
                      {field.options?.map((opt, i) => (
                        <option key={i} value={opt}>{opt}</option>
                      ))}
                    </select>
                  )}

                  {field.type === 'radio' && (
                    <div className="flex flex-wrap gap-4">
                      {field.options?.map((opt, i) => (
                        <label key={i} className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="radio" 
                            name={field.id} 
                            value={opt}
                            onChange={e => setCurrentFormResponse({...currentFormResponse, [field.id]: e.target.value})}
                            className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className="text-sm text-slate-600">{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {field.type === 'checkbox' && (
                    <div className="flex flex-wrap gap-4">
                      {field.options?.map((opt, i) => (
                        <label key={i} className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox" 
                            value={opt}
                            onChange={e => {
                              const current = currentFormResponse[field.id] || [];
                              const next = e.target.checked 
                                ? [...current, opt]
                                : current.filter((o: string) => o !== opt);
                              setCurrentFormResponse({...currentFormResponse, [field.id]: next});
                            }}
                            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className="text-sm text-slate-600">{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
                <button 
                  onClick={() => setIsFillingForm(false)}
                  className="px-6 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-2xl transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleSaveFormResponse}
                  disabled={saving}
                  className="px-8 py-3 bg-emerald-600 text-white font-bold rounded-2xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Salvar Respostas'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Modal Visualizar Cardápio */}
      {selectedMenuForView && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-slate-50 rounded-3xl w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="text-xl font-display font-bold text-slate-900">Visualizar Cardápio</h2>
              <button 
                onClick={() => setSelectedMenuForView(null)} 
                className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
              >
                <X className="w-6 h-6 text-slate-400" />
              </button>
            </div>
            <div className="p-8">
              <MealPlanner menu={selectedMenuForView} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
