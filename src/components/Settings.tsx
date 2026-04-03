import { useState, Dispatch, SetStateAction, ChangeEvent } from 'react';
import { Profile, Theme } from '../types';
import { themes, generateThemeFromHex, applyTheme } from '../utils/theme';
import { 
  User, Building, Sparkles, Shield, Camera, Palette, 
  Save, LogOut, Download, Upload, CheckCircle, RefreshCw
} from 'lucide-react';
import { auth, db, OperationType, handleFirestoreError } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';

interface SettingsProps {
  profile: Profile;
  onLogout: () => void;
  setProfile: Dispatch<SetStateAction<Profile | null>>;
}

export default function Settings({ profile, onLogout, setProfile }: SettingsProps) {
  const [activeTab, setActiveTab] = useState('perfil');
  const [formData, setFormData] = useState<Profile>(profile);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) return;

    setLoading(true);
    const path = `users/${user.uid}`;
    
    try {
      await setDoc(doc(db, path), formData);
      setProfile(formData);
      applyTheme(formData.tema);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>, field: 'foto' | 'logo') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, [field]: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleThemeSelect = (theme: Theme) => {
    setFormData(prev => ({ ...prev, tema: theme }));
  };

  const handleCustomColor = (color: string) => {
    const customTheme = generateThemeFromHex(color);
    setFormData(prev => ({ ...prev, tema: customTheme }));
  };

  const tabs = [
    { id: 'perfil', label: 'Perfil Profissional', icon: User },
    { id: 'consultorio', label: 'Consultório e Visual', icon: Building },
    { id: 'ia', label: 'Estilo IA', icon: Sparkles },
    { id: 'conta', label: 'Conta e Dados', icon: Shield },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Configurações</h1>
          <p className="text-slate-500">Personalize sua experiência e identidade visual.</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={loading}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50"
        >
          {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          Salvar Alterações
        </button>
      </div>

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <CheckCircle className="w-5 h-5" /> Configurações salvas com sucesso!
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Tabs */}
        <div className="space-y-2">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all ${
                activeTab === tab.id 
                  ? 'bg-white text-emerald-600 shadow-sm border border-slate-100' 
                  : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span className="font-bold text-sm">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="lg:col-span-3 bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
          {activeTab === 'perfil' && (
            <div className="space-y-8">
              <div className="flex items-center gap-8">
                <div className="relative group">
                  <div className="w-32 h-32 rounded-full overflow-hidden bg-slate-100 border-4 border-white shadow-lg">
                    {formData.foto ? (
                      <img src={formData.foto} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <User className="w-12 h-12" />
                      </div>
                    )}
                  </div>
                  <label className="absolute bottom-0 right-0 bg-emerald-600 text-white p-2 rounded-full cursor-pointer shadow-lg hover:bg-emerald-700 transition-colors">
                    <Camera className="w-5 h-5" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange(e, 'foto')} />
                  </label>
                </div>
                <div>
                  <h3 className="text-xl font-display font-bold text-slate-900">Foto Profissional</h3>
                  <p className="text-sm text-slate-500">Esta foto aparecerá na sua sidebar e nos documentos gerados.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Nome Completo</label>
                  <input 
                    type="text" 
                    value={formData.nome}
                    onChange={e => setFormData(p => ({ ...p, nome: e.target.value }))}
                    className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">CRN</label>
                  <input 
                    type="text" 
                    value={formData.crn}
                    onChange={e => setFormData(p => ({ ...p, crn: e.target.value }))}
                    className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Especialidade</label>
                  <select 
                    value={formData.especialidade}
                    onChange={e => setFormData(p => ({ ...p, especialidade: e.target.value }))}
                    className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option>Nutrição Clínica</option>
                    <option>Nutrição Esportiva</option>
                    <option>Materno-Infantil</option>
                    <option>Funcional</option>
                    <option>Oncológica</option>
                    <option>Bariátrica</option>
                    <option>Comportamental</option>
                    <option>Outra</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Telefone Profissional</label>
                  <input 
                    type="text" 
                    value={formData.telefone}
                    onChange={e => setFormData(p => ({ ...p, telefone: e.target.value }))}
                    className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'consultorio' && (
            <div className="space-y-8">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Nome do Consultório</label>
                <input 
                  type="text" 
                  value={formData.nomeConsultorio}
                  onChange={e => setFormData(p => ({ ...p, nomeConsultorio: e.target.value }))}
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-4">Temas Predefinidos</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {Object.values(themes).map(t => (
                    <button
                      key={t.id}
                      onClick={() => handleThemeSelect(t)}
                      className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                        formData.tema?.id === t.id ? 'border-emerald-500 bg-emerald-50' : 'border-slate-100 hover:border-slate-200'
                      }`}
                    >
                      <div className="flex gap-1">
                        <div className="w-8 h-8 rounded-full shadow-sm" style={{ backgroundColor: t.primary }} />
                        <div className="w-8 h-8 rounded-full shadow-sm" style={{ backgroundColor: t.secondary }} />
                      </div>
                      <span className="text-xs font-bold capitalize text-slate-600">{t.id}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-4">Cor da Marca (Custom)</label>
                <div className="flex items-center gap-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <input 
                    type="color" 
                    value={formData.tema?.primary || '#059669'}
                    onChange={e => handleCustomColor(e.target.value)}
                    className="w-16 h-16 rounded-xl cursor-pointer border-none shadow-md"
                  />
                  <div>
                    <p className="font-bold text-slate-900">Seletor de Cor</p>
                    <p className="text-sm text-slate-500">Escolha a cor principal da sua marca e nós geramos o tema.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ia' && (
            <div className="space-y-8">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-4">Estilo de Comunicação da IA</label>
                <div className="grid grid-cols-1 gap-4">
                  {[
                    { id: 'tecnico', title: 'Técnico-Científico', desc: 'Ideal para laudos e prontuários médicos.' },
                    { id: 'acessivel', title: 'Acessível ao Paciente', desc: 'Ideal para orientações diretas ao paciente.' },
                    { id: 'equilibrado', title: 'Equilibrado', desc: 'O melhor dos dois mundos.' }
                  ].map(style => (
                    <button
                      key={style.id}
                      onClick={() => setFormData(p => ({ ...p, estiloParecer: style.id as any }))}
                      className={`w-full p-6 rounded-2xl border-2 text-left transition-all ${
                        formData.estiloParecer === style.id ? 'border-emerald-500 bg-emerald-50' : 'border-slate-100 hover:border-slate-200'
                      }`}
                    >
                      <h4 className="font-bold text-slate-900">{style.title}</h4>
                      <p className="text-sm text-slate-500">{style.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Instruções de Personalização</label>
                <textarea 
                  value={formData.instrucoesIA}
                  onChange={e => setFormData(p => ({ ...p, instrucoesIA: e.target.value }))}
                  className="w-full h-40 p-4 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                  placeholder="Ex: Sempre cite a nutrição funcional, inclua sugestões de chás..."
                />
              </div>
            </div>
          )}

          {activeTab === 'conta' && (
            <div className="space-y-8">
              <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                <h3 className="font-bold text-slate-900 mb-4">Gerenciamento de Dados</h3>
                <p className="text-sm text-slate-500 mb-6">Seus dados estão sincronizados com a nuvem de forma segura.</p>
              </div>

              <div className="pt-8 border-t border-slate-100">
                <button 
                  onClick={onLogout}
                  className="text-red-600 font-bold flex items-center gap-2 hover:underline"
                >
                  <LogOut className="w-5 h-5" /> Sair da Conta
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
