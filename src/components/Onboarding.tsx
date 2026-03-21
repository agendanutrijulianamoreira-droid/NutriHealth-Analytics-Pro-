import { useState, ChangeEvent } from 'react';
import { Profile, Theme } from '../types';
import { themes, generateThemeFromHex } from '../utils/theme';
import { 
  Heart, User, Building, Sparkles, CheckCircle, 
  ArrowRight, ArrowLeft, Camera, Palette, 
  MessageSquare, BookOpen, UserCheck, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db, OperationType, handleFirestoreError } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';

interface OnboardingProps {
  email: string;
  onComplete: (profile: Profile) => void;
}

export default function Onboarding({ email, onComplete }: OnboardingProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Partial<Profile>>({
    nome: '',
    crn: '',
    especialidade: 'Nutrição Clínica',
    telefone: '',
    emailProfissional: email,
    foto: '',
    nomeConsultorio: '',
    logo: '',
    tema: themes.esmeralda,
    estiloParecer: 'equilibrado',
    instrucoesIA: '',
    onboardingCompleto: false,
    createdAt: new Date().toISOString()
  });

  const nextStep = () => setStep(s => Math.min(s + 1, 5));
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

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

  const finish = async () => {
    const user = auth.currentUser;
    if (!user) return;

    setLoading(true);
    const finalProfile = { ...formData, onboardingCompleto: true } as Profile;
    
    try {
      await setDoc(doc(db, 'users', user.uid), finalProfile);
      onComplete(finalProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { icon: Heart, label: 'Bem-vinda' },
    { icon: User, label: 'Profissional' },
    { icon: Building, label: 'Consultório' },
    { icon: Sparkles, label: 'Estilo IA' },
    { icon: CheckCircle, label: 'Pronto' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      {/* Progress Bar */}
      <div className="max-w-4xl w-full mb-12">
        <div className="flex items-center justify-between relative">
          <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-200 -translate-y-1/2 z-0" />
          <div 
            className="absolute top-1/2 left-0 h-0.5 bg-emerald-500 -translate-y-1/2 z-0 transition-all duration-500" 
            style={{ width: `${((step - 1) / 4) * 100}%` }}
          />
          {steps.map((s, i) => (
            <div key={i} className="relative z-10 flex flex-col items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ${
                step > i + 1 ? 'bg-emerald-500 text-white' : 
                step === i + 1 ? 'bg-emerald-600 text-white ring-4 ring-emerald-100' : 
                'bg-white text-slate-400 border-2 border-slate-200'
              }`}>
                <s.icon className="w-5 h-5" />
              </div>
              <span className={`text-xs mt-2 font-medium ${step === i + 1 ? 'text-emerald-700' : 'text-slate-400'}`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div 
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="p-12 text-center"
            >
              <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-8">
                <Heart className="w-12 h-12 text-emerald-600 fill-emerald-600" />
              </div>
              <h2 className="text-4xl font-display font-bold text-slate-900 mb-4">Bem-vinda ao NutriHealth!</h2>
              <p className="text-xl text-slate-600 mb-12">Vamos configurar seu consultório digital inteligente em apenas 2 minutos.</p>
              <button 
                onClick={nextStep}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-10 py-4 rounded-2xl font-bold text-lg transition-all shadow-xl shadow-emerald-200 flex items-center gap-2 mx-auto"
              >
                Começar <ArrowRight className="w-6 h-6" />
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div 
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="p-10"
            >
              <h2 className="text-2xl font-display font-bold text-slate-900 mb-6 flex items-center gap-2">
                <User className="text-emerald-600" /> Seus Dados Profissionais
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2 flex justify-center mb-4">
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
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nome Completo</label>
                  <input 
                    type="text" 
                    value={formData.nome}
                    onChange={e => setFormData(p => ({ ...p, nome: e.target.value }))}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="Dra. Juliana Moreira"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">CRN</label>
                  <input 
                    type="text" 
                    value={formData.crn}
                    onChange={e => setFormData(p => ({ ...p, crn: e.target.value }))}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="CRN-3 12345"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Especialidade</label>
                  <select 
                    value={formData.especialidade}
                    onChange={e => setFormData(p => ({ ...p, especialidade: e.target.value }))}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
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
                  <label className="block text-sm font-medium text-slate-700 mb-1">Telefone Profissional</label>
                  <input 
                    type="text" 
                    value={formData.telefone}
                    onChange={e => setFormData(p => ({ ...p, telefone: e.target.value }))}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="(11) 99999-9999"
                  />
                </div>
              </div>
              <div className="mt-10 flex justify-between">
                <button onClick={prevStep} className="flex items-center gap-2 text-slate-500 font-medium hover:text-slate-700">
                  <ArrowLeft className="w-5 h-5" /> Voltar
                </button>
                <button 
                  onClick={nextStep} 
                  disabled={!formData.nome || !formData.crn}
                  className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all disabled:opacity-50"
                >
                  Próximo
                </button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div 
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="p-10"
            >
              <h2 className="text-2xl font-display font-bold text-slate-900 mb-6 flex items-center gap-2">
                <Building className="text-emerald-600" /> Identidade do Consultório
              </h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nome do Consultório</label>
                  <input 
                    type="text" 
                    value={formData.nomeConsultorio}
                    onChange={e => setFormData(p => ({ ...p, nomeConsultorio: e.target.value }))}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="Espaço Saúde & Nutrição"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-3">Escolha seu Tema Visual</label>
                  <div className="grid grid-cols-3 gap-4">
                    {Object.values(themes).map(t => (
                      <button
                        key={t.id}
                        onClick={() => handleThemeSelect(t)}
                        className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                          formData.tema?.id === t.id ? 'border-emerald-500 bg-emerald-50' : 'border-slate-100 hover:border-slate-200'
                        }`}
                      >
                        <div className="flex gap-1">
                          <div className="w-6 h-6 rounded-full" style={{ backgroundColor: t.primary }} />
                          <div className="w-6 h-6 rounded-full" style={{ backgroundColor: t.secondary }} />
                        </div>
                        <span className="text-xs font-medium capitalize">{t.id}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Cor Personalizada</label>
                  <div className="flex items-center gap-4">
                    <input 
                      type="color" 
                      value={formData.tema?.primary || '#059669'}
                      onChange={e => handleCustomColor(e.target.value)}
                      className="w-12 h-12 rounded-lg cursor-pointer border-none"
                    />
                    <span className="text-sm text-slate-500">Ou escolha uma cor HEX específica</span>
                  </div>
                </div>
              </div>
              <div className="mt-10 flex justify-between">
                <button onClick={prevStep} className="flex items-center gap-2 text-slate-500 font-medium hover:text-slate-700">
                  <ArrowLeft className="w-5 h-5" /> Voltar
                </button>
                <button 
                  onClick={nextStep}
                  disabled={!formData.nomeConsultorio}
                  className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all disabled:opacity-50"
                >
                  Próximo
                </button>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div 
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="p-10"
            >
              <h2 className="text-2xl font-display font-bold text-slate-900 mb-2 flex items-center gap-2">
                <Sparkles className="text-emerald-600" /> Estilo dos Pareceres
              </h2>
              <p className="text-slate-500 mb-8">Como você quer que seus pareceres gerados por IA soem?</p>
              
              <div className="space-y-4 mb-8">
                {[
                  { id: 'tecnico', icon: BookOpen, title: 'Técnico-Científico', desc: 'Linguagem formal com citações de artigos e diretrizes clínicas.' },
                  { id: 'acessivel', icon: MessageSquare, title: 'Acessível ao Paciente', desc: 'Linguagem clara e acolhedora, fácil para o paciente entender.' },
                  { id: 'equilibrado', icon: UserCheck, title: 'Equilibrado', desc: 'Mistura linguagem técnica com explicações acessíveis e resumos.' }
                ].map(style => (
                  <button
                    key={style.id}
                    onClick={() => setFormData(p => ({ ...p, estiloParecer: style.id as any }))}
                    className={`w-full p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-4 ${
                      formData.estiloParecer === style.id ? 'border-emerald-500 bg-emerald-50' : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <div className={`p-2 rounded-xl ${formData.estiloParecer === style.id ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <style.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{style.title}</h3>
                      <p className="text-sm text-slate-500">{style.desc}</p>
                    </div>
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Instruções adicionais para a IA</label>
                <textarea 
                  value={formData.instrucoesIA}
                  onChange={e => setFormData(p => ({ ...p, instrucoesIA: e.target.value }))}
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none h-24 resize-none"
                  placeholder="Ex: Sempre incluir sugestões de receitas, focar em alimentação plant-based..."
                />
              </div>

              <div className="mt-10 flex justify-between">
                <button onClick={prevStep} className="flex items-center gap-2 text-slate-500 font-medium hover:text-slate-700">
                  <ArrowLeft className="w-5 h-5" /> Voltar
                </button>
                <button onClick={nextStep} className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all">
                  Próximo
                </button>
              </div>
            </motion.div>
          )}

          {step === 5 && (
            <motion.div 
              key="step5"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-10 text-center"
            >
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-10 h-10 text-emerald-600" />
              </div>
              <h2 className="text-3xl font-display font-bold text-slate-900 mb-2">Tudo pronto!</h2>
              <p className="text-slate-500 mb-10">Seu consultório está configurado e pronto para uso.</p>

              <div className="bg-slate-50 rounded-3xl p-6 mb-10 text-left border border-slate-100">
                <div className="flex items-center gap-4 mb-6">
                  <img src={formData.foto || 'https://picsum.photos/seed/doctor/200'} className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-md" />
                  <div>
                    <h3 className="font-bold text-slate-900">{formData.nome}</h3>
                    <p className="text-sm text-slate-500">{formData.crn} • {formData.especialidade}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-3">
                    <Palette className="w-5 h-5 text-emerald-600" />
                    <span className="text-sm font-medium text-slate-700">Identidade Visual</span>
                  </div>
                  <div className="flex gap-1">
                    <div className="w-6 h-6 rounded-full" style={{ backgroundColor: formData.tema?.primary }} />
                    <div className="w-6 h-6 rounded-full" style={{ backgroundColor: formData.tema?.secondary }} />
                  </div>
                </div>
              </div>

              <button 
                onClick={finish}
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-2xl font-bold text-lg transition-all shadow-xl shadow-emerald-200 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <>Começar a usar o NutriHealth 🚀</>
                )}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
