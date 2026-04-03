import { useState, useEffect, ChangeEvent } from 'react';
import { Profile, Patient, MenuPlan } from '../types';
import { callOrganizer, callEvaluator, callDesigner, callMenuPlanner } from '../services/geminiService';
import MealPlanner from './MealPlanner';
import { 
  Sparkles, FileText, Layout, CheckCircle, Clock, 
  AlertCircle, ArrowRight, Download, Save, Edit3, 
  FileUp, Search, User, ChevronRight, RefreshCw, Activity, Apple
} from 'lucide-react';
import { auth, db, OperationType, handleFirestoreError } from '../firebase';
import { collection, onSnapshot, addDoc, query, orderBy } from 'firebase/firestore';

interface AIPipelineProps {
  profile: Profile;
  onComplete: () => void;
}

export default function AIPipeline({ profile, onComplete }: AIPipelineProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [rawContent, setRawContent] = useState('');
  const [uploadedFile, setUploadedFile] = useState<{ data: string, mimeType: string } | null>(null);
  const [organizedData, setOrganizedData] = useState<any>(null);
  const [reportContent, setReportContent] = useState('');
  const [htmlDesign, setHtmlDesign] = useState('');
  const [menuPlan, setMenuPlan] = useState<MenuPlan | null>(null);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      setUploadedFile({
        data: base64,
        mimeType: file.type
      });
      setIsUploading(false);
    };
    reader.onerror = () => {
      setError('Erro ao ler o arquivo.');
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const path = `users/${user.uid}/patients`;
    const q = query(collection(db, path), orderBy('nome', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const patientsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Patient[];
      setPatients(patientsData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, []);

  const handleOrganize = async () => {
    if (!rawContent && !uploadedFile) return;
    setLoading(true);
    setError('');
    try {
      const result = await callOrganizer(rawContent, uploadedFile || undefined);
      setOrganizedData(result);
      setStep(2);
    } catch (err) {
      setError('Erro ao organizar dados. Tente novamente.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEvaluate = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await callEvaluator(organizedData, profile);
      setReportContent(result || '');
      setStep(3);
    } catch (err) {
      setError('Erro ao gerar parecer. Tente novamente.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDesign = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await callDesigner(reportContent, profile);
      setHtmlDesign(result || '');
      setStep(4);
    } catch (err) {
      setError('Erro ao gerar design. Tente novamente.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user || !selectedPatientId) return;

    setLoading(true);
    const path = `users/${user.uid}/patients/${selectedPatientId}/pareceres`;
    
    try {
      const reportData = {
        pacienteId: selectedPatientId,
        data: new Date().toISOString(),
        conteudo: reportContent,
        htmlDesign: htmlDesign,
        crn: profile.crn
      };
      
      await addDoc(collection(db, path), reportData);
      
      alert('Parecer salvo com sucesso na ficha do paciente!');
      onComplete();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMenu = async (menuToSave: MenuPlan) => {
    const user = auth.currentUser;
    if (!user || !selectedPatientId) return;

    setLoading(true);
    const path = `users/${user.uid}/patients/${selectedPatientId}/cardapios`;
    
    try {
      await addDoc(collection(db, path), menuToSave);
      alert('Cardápio salvo com sucesso na ficha do paciente!');
      onComplete();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateMenu = async () => {
    if (!reportContent) return;

    setLoading(true);
    setError('');

    try {
      const result = await callMenuPlanner(reportContent, profile);
      
      // Garantir IDs básicos caso a IA falhe em algum
      const menuWithIds: MenuPlan = {
        ...result,
        id: Math.random().toString(36).substr(2, 9),
        pacienteId: selectedPatientId,
        data: new Date().toISOString()
      };

      setMenuPlan(menuWithIds);
      setStep(5);
    } catch (err) {
      setError('Erro ao gerar cardápio. Tente novamente.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlDesign);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 500);
    }
  };

  const pipelineSteps = [
    { id: 1, label: 'Entrada', icon: FileText },
    { id: 2, label: 'Organização', icon: Search },
    { id: 3, label: 'Avaliação', icon: Sparkles },
    { id: 4, label: 'Design', icon: Layout },
    { id: 5, label: 'Cardápio', icon: Apple }
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Parecer Inteligente</h1>
          <p className="text-slate-500">Pipeline de IA para geração de pareceres clínicos profissionais.</p>
        </div>
      </div>

      {/* Pipeline Progress */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
        <div className="flex items-center justify-between relative max-w-2xl mx-auto">
          <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-100 -translate-y-1/2 z-0" />
          <div 
            className="absolute top-1/2 left-0 h-0.5 bg-emerald-500 -translate-y-1/2 z-0 transition-all duration-500" 
            style={{ width: `${((step - 1) / 4) * 100}%` }}
          />
          {pipelineSteps.map((s, i) => (
            <div key={s.id} className="relative z-10 flex flex-col items-center">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 ${
                step > s.id ? 'bg-emerald-500 text-white' : 
                step === s.id ? 'bg-emerald-600 text-white ring-8 ring-emerald-50 animate-pulse-soft' : 
                'bg-white text-slate-300 border-2 border-slate-100'
              }`}>
                {step > s.id ? <CheckCircle className="w-6 h-6" /> : <s.icon className="w-6 h-6" />}
              </div>
              <span className={`text-xs mt-3 font-bold uppercase tracking-wider ${step === s.id ? 'text-emerald-700' : 'text-slate-400'}`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {step === 1 && (
          <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Selecionar Paciente</label>
                <select 
                  value={selectedPatientId}
                  onChange={e => setSelectedPatientId(e.target.value)}
                  className="w-full p-3 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="">Selecione um paciente...</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.nome}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Upload de Exame (PDF ou Imagem)</label>
                <input 
                  type="file" 
                  id="pdf-upload" 
                  className="hidden" 
                  accept=".pdf,image/*"
                  onChange={handleFileUpload}
                />
                <label 
                  htmlFor="pdf-upload"
                  className={`border-2 border-dashed rounded-2xl p-4 flex items-center justify-center gap-3 transition-all cursor-pointer ${
                    uploadedFile ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-400 hover:border-emerald-500 hover:text-emerald-600'
                  }`}
                >
                  {isUploading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <FileUp className="w-5 h-5" />}
                  <span className="text-sm font-medium">
                    {isUploading ? 'Processando...' : uploadedFile ? 'Arquivo carregado com sucesso!' : 'Arraste ou clique para enviar exames'}
                  </span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Dados Brutos / Anotações da Consulta</label>
              <textarea 
                value={rawContent}
                onChange={e => setRawContent(e.target.value)}
                className="w-full h-64 p-4 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none resize-none font-mono text-sm"
                placeholder="Cole aqui os dados da bioimpedância, resultados de exames, anotações da anamnese, etc..."
              />
            </div>

            <div className="flex justify-end">
              <button 
                onClick={handleOrganize}
                disabled={loading || (!rawContent && !uploadedFile) || !selectedPatientId}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-10 py-4 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-xl shadow-emerald-200 disabled:opacity-50"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                Organizar Dados com IA
              </button>
            </div>
          </div>
        )}

        {step === 2 && organizedData && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                <h3 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <User className="text-emerald-600" /> Dados do Paciente
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Nome</span>
                    <span className="text-sm font-bold text-slate-700">{organizedData.paciente?.nome || 'Não informado'}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Idade</span>
                    <span className="text-sm font-bold text-slate-700">{organizedData.paciente?.idade ? `${organizedData.paciente.idade} anos` : 'Não informada'}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Sexo</span>
                    <span className="text-sm font-bold text-slate-700">{organizedData.paciente?.sexo || 'Não informado'}</span>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                <h3 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <Activity className="text-emerald-600" /> Antropometria
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(organizedData.antropometria || {}).map(([key, value]) => (
                    key !== 'outros' && value && (
                      <div key={key} className="p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                        <span className="text-[10px] uppercase font-bold text-emerald-600 block">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                        <span className="text-sm font-bold text-emerald-900">{value as string}</span>
                      </div>
                    )
                  ))}
                  {organizedData.antropometria?.outros && (
                    <div className="col-span-2 p-3 bg-slate-50 rounded-xl">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Outros Dados</span>
                      <span className="text-xs text-slate-600">{organizedData.antropometria.outros}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                <h3 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <AlertCircle className="text-amber-600" /> Alertas e Faltantes
                </h3>
                <div className="space-y-2">
                  {organizedData.alertas?.map((a: string, i: number) => (
                    <div key={i} className="text-xs p-2 bg-amber-50 text-amber-700 rounded-lg border border-amber-100 flex items-center gap-2">
                      <AlertCircle className="w-3 h-3" /> {a}
                    </div>
                  ))}
                  {organizedData.dadosFaltantes?.map((d: string, i: number) => (
                    <div key={i} className="text-xs p-2 bg-red-50 text-red-700 rounded-lg border border-red-100 flex items-center gap-2">
                      <Clock className="w-3 h-3" /> {d}
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                <h3 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <FileText className="text-emerald-600" /> Anamnese
                </h3>
                <pre className="text-xs bg-slate-50 p-4 rounded-xl overflow-auto max-h-40">{JSON.stringify(organizedData.anamnese, null, 2)}</pre>
              </div>
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm md:col-span-2">
                <h3 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <Activity className="text-emerald-600" /> Exames Laboratoriais
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                      <tr>
                        <th className="px-4 py-2">Exame</th>
                        <th className="px-4 py-2">Resultado</th>
                        <th className="px-4 py-2">Unidade</th>
                        <th className="px-4 py-2">Referência</th>
                      </tr>
                    </thead>
                    <tbody>
                      {organizedData.exames?.map((ex: any, i: number) => (
                        <tr key={i} className="border-b border-slate-50">
                          <td className="px-4 py-2 font-medium">{ex.nome}</td>
                          <td className="px-4 py-2">{ex.resultado}</td>
                          <td className="px-4 py-2 text-slate-500">{ex.unidade}</td>
                          <td className="px-4 py-2 text-slate-400 text-xs">{ex.referencia}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="flex justify-between">
              <button onClick={() => setStep(1)} className="text-slate-500 font-bold hover:text-slate-700">← Voltar e Corrigir</button>
              <button 
                onClick={handleEvaluate}
                disabled={loading}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-10 py-4 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-xl shadow-emerald-200 disabled:opacity-50"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" />}
                Confirmar e Gerar Parecer Clínico
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-8 border-l-8 border-emerald-500 shadow-sm">
              <h3 className="text-2xl font-display font-bold text-slate-900 mb-6 flex items-center gap-2">
                <Sparkles className="text-emerald-600" /> Parecer Clínico Gerado
              </h3>
              <div className="prose prose-slate max-w-none">
                <textarea 
                  value={reportContent}
                  onChange={e => setReportContent(e.target.value)}
                  className="w-full h-[600px] p-6 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-emerald-500 outline-none font-sans leading-relaxed"
                />
              </div>
            </div>

            <div className="flex justify-between">
              <button onClick={() => setStep(2)} className="text-slate-500 font-bold hover:text-slate-700">← Voltar</button>
              <button 
                onClick={handleDesign}
                disabled={loading}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-10 py-4 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-xl shadow-emerald-200 disabled:opacity-50"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Layout className="w-5 h-5" />}
                Aprovar e Gerar Design Final
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-display font-bold text-slate-900">Preview do Documento</h3>
                <div className="flex gap-3">
                  <button onClick={handleExportPDF} className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-slate-800 transition-all">
                    <Download className="w-5 h-5" /> Exportar PDF
                  </button>
                  <button onClick={handleSave} className="bg-emerald-600 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200">
                    <Save className="w-5 h-5" /> Salvar na Ficha
                  </button>
                  <button 
                    onClick={handleGenerateMenu}
                    disabled={loading}
                    className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-slate-800 transition-all shadow-lg"
                  >
                    {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                    Próximo: Gerar Cardápio
                  </button>
                </div>
              </div>
              
              <div className="border-4 border-slate-100 rounded-3xl overflow-hidden bg-slate-50 p-8">
                <div 
                  className="bg-white shadow-2xl mx-auto max-w-[800px] min-h-[1100px] p-12"
                  dangerouslySetInnerHTML={{ __html: htmlDesign }}
                />
              </div>
            </div>

            <div className="flex justify-start">
              <button onClick={() => setStep(3)} className="text-slate-500 font-bold hover:text-slate-700 flex items-center gap-2">
                <Edit3 className="w-5 h-5" /> Editar Conteúdo
              </button>
            </div>
          </div>
        )}

        {step === 5 && menuPlan && (
          <MealPlanner 
            menu={menuPlan}
            onSave={handleSaveMenu}
          />
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5" /> {error}
        </div>
      )}
    </div>
  );
}
