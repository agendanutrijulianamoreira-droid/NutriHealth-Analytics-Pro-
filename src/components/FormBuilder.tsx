import { useState, useEffect } from 'react';
import { CustomForm, FormField } from '../types';
import { 
  Plus, Trash2, GripVertical, Save, FileText, 
  Type, AlignLeft, Hash, List, CheckSquare, Radio, Eye, ArrowLeft, Loader2
} from 'lucide-react';
import { auth, db, OperationType, handleFirestoreError } from '../firebase';
import { collection, onSnapshot, addDoc, setDoc, doc, deleteDoc } from 'firebase/firestore';

export default function FormBuilder() {
  const [forms, setForms] = useState<CustomForm[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentForm, setCurrentForm] = useState<Partial<CustomForm>>({
    nome: '',
    descricao: '',
    campos: [],
    createdAt: new Date().toISOString()
  });

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const path = `users/${user.uid}/customForms`;
    const unsubscribe = onSnapshot(collection(db, path), (snapshot) => {
      setForms(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as CustomForm)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, []);

  const addField = (type: FormField['type']) => {
    const newField: FormField = {
      id: Math.random().toString(36).substr(2, 9),
      label: 'Pergunta do Campo',
      type,
      required: true,
      options: type === 'select' || type === 'radio' ? ['Opção 1', 'Opção 2'] : undefined
    };
    setCurrentForm(prev => ({
      ...prev,
      campos: [...(prev.campos || []), newField]
    }));
  };

  const removeField = (id: string) => {
    setCurrentForm(prev => ({
      ...prev,
      campos: (prev.campos || []).filter(f => f.id !== id)
    }));
  };

  const updateField = (id: string, updates: Partial<FormField>) => {
    setCurrentForm(prev => ({
      ...prev,
      campos: (prev.campos || []).map(f => f.id === id ? { ...f, ...updates } : f)
    }));
  };

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) return;

    setSaving(true);
    const path = `users/${user.uid}/customForms`;
    
    try {
      if (currentForm.id) {
        // Update existing
        const formRef = doc(db, path, currentForm.id);
        await setDoc(formRef, { ...currentForm, updatedAt: new Date().toISOString() });
      } else {
        // Create new
        const formToSave = {
          ...currentForm,
          createdAt: new Date().toISOString()
        };
        await addDoc(collection(db, path), formToSave);
      }
      
      setIsCreating(false);
      setIsPreviewing(false);
      setCurrentForm({ nome: '', descricao: '', campos: [], createdAt: new Date().toISOString() });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este modelo?')) return;
    const user = auth.currentUser;
    if (!user) return;

    const path = `users/${user.uid}/customForms`;
    try {
      await deleteDoc(doc(db, path, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleEdit = (form: CustomForm) => {
    setCurrentForm(form);
    setIsCreating(true);
  };

  const fieldTypes = [
    { type: 'text', label: 'Texto Curto', icon: Type },
    { type: 'textarea', label: 'Texto Longo', icon: AlignLeft },
    { type: 'number', label: 'Número', icon: Hash },
    { type: 'select', label: 'Seleção', icon: List },
    { type: 'radio', label: 'Opção Única', icon: Radio },
    { type: 'checkbox', label: 'Múltipla Escolha', icon: CheckSquare },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Criador de Formulários</h1>
          <p className="text-slate-500">Crie modelos de anamnese e acompanhamento personalizados.</p>
        </div>
        {!isCreating && (
          <button 
            onClick={() => setIsCreating(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-200"
          >
            <Plus className="w-5 h-5" /> Criar Novo Modelo
          </button>
        )}
      </div>

      {isCreating ? (
        isPreviewing ? (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex items-center justify-between">
              <button 
                onClick={() => setIsPreviewing(false)}
                className="flex items-center gap-2 text-slate-500 font-bold hover:text-slate-700 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" /> Voltar para Edição
              </button>
              <div className="px-4 py-1.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold uppercase tracking-wider">
                Modo Visualização
              </div>
            </div>

            <div className="max-w-3xl mx-auto bg-white rounded-3xl p-8 md:p-12 border border-slate-100 shadow-xl space-y-10">
              <div className="space-y-2 border-b border-slate-50 pb-8">
                <h2 className="text-3xl font-display font-bold text-slate-900">{currentForm.nome || 'Sem Nome'}</h2>
                <p className="text-slate-500">{currentForm.descricao || 'Sem descrição.'}</p>
              </div>

              <div className="space-y-8">
                {currentForm.campos?.map((field) => (
                  <div key={field.id} className="space-y-3">
                    <label className="block text-sm font-bold text-slate-700">
                      {field.label} {field.required && <span className="text-red-500">*</span>}
                    </label>
                    
                    {field.type === 'text' && (
                      <input 
                        type="text"
                        placeholder="Resposta curta..."
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                      />
                    )}

                    {field.type === 'textarea' && (
                      <textarea 
                        placeholder="Sua resposta longa aqui..."
                        className="w-full h-32 p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 resize-none transition-all"
                      />
                    )}

                    {field.type === 'number' && (
                      <input 
                        type="number"
                        placeholder="0"
                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                      />
                    )}

                    {field.type === 'select' && (
                      <select className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all appearance-none cursor-pointer">
                        <option value="">Selecione uma opção...</option>
                        {field.options?.map((opt, i) => (
                          <option key={i} value={opt}>{opt}</option>
                        ))}
                      </select>
                    )}

                    {field.type === 'radio' && (
                      <div className="space-y-2">
                        {field.options?.map((opt, i) => (
                          <label key={i} className="flex items-center gap-3 p-4 bg-slate-50 border border-slate-100 rounded-2xl cursor-pointer hover:bg-slate-100 transition-all">
                            <input type="radio" name={field.id} className="w-4 h-4 text-emerald-600 focus:ring-emerald-500" />
                            <span className="text-sm text-slate-600 font-medium">{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {field.type === 'checkbox' && (
                      <div className="space-y-2">
                        {field.options?.map((opt, i) => (
                          <label key={i} className="flex items-center gap-3 p-4 bg-slate-50 border border-slate-100 rounded-2xl cursor-pointer hover:bg-slate-100 transition-all">
                            <input type="checkbox" className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500" />
                            <span className="text-sm text-slate-600 font-medium">{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-8 border-t border-slate-50">
                <button className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-emerald-100 hover:bg-emerald-700 transition-all">
                  Enviar Respostas
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Editor */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm space-y-6">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-lg font-display font-bold text-slate-900">Configurações do Formulário</h2>
                  <button 
                    onClick={() => setIsPreviewing(true)}
                    className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-bold text-sm transition-colors"
                  >
                    <Eye className="w-4 h-4" /> Visualizar como Paciente
                  </button>
                </div>
                <input 
                  type="text" 
                  value={currentForm.nome}
                  onChange={e => setCurrentForm(p => ({ ...p, nome: e.target.value }))}
                  className="w-full text-2xl font-display font-bold text-slate-900 border border-slate-100 rounded-xl px-4 py-2 focus:ring-2 focus:ring-emerald-500 outline-none placeholder:text-slate-300"
                  placeholder="Nome do Formulário"
                />
                <input 
                  type="text" 
                  value={currentForm.descricao}
                  onChange={e => setCurrentForm(p => ({ ...p, descricao: e.target.value }))}
                  className="w-full text-slate-500 border border-slate-100 rounded-xl px-4 py-2 focus:ring-2 focus:ring-emerald-500 outline-none placeholder:text-slate-300"
                  placeholder="Breve descrição do propósito deste formulário..."
                />
              </div>

              <div className="space-y-4">
                {currentForm.campos?.map((field, index) => (
                  <div key={field.id} className="p-6 bg-slate-50 rounded-2xl border border-slate-100 group relative">
                    <div className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab">
                      <GripVertical className="w-5 h-5 text-slate-300" />
                    </div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-4">
                        <div className="flex items-center gap-4">
                          <div className="flex-1 relative">
                            <input 
                              type="text" 
                              value={field.label}
                              onChange={e => updateField(field.id, { label: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 font-bold text-slate-700 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                              placeholder="Pergunta ou Título do Campo"
                            />
                          </div>
                          <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Obrigatório</label>
                            <input 
                              type="checkbox" 
                              checked={field.required}
                              onChange={e => updateField(field.id, { required: e.target.checked })}
                              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                            />
                          </div>
                        </div>
                        
                        {(field.type === 'select' || field.type === 'radio' || field.type === 'checkbox') && (
                          <div className="space-y-2 pl-4 border-l-2 border-slate-200">
                            {field.options?.map((opt, optIdx) => (
                              <div key={optIdx} className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                                <input 
                                  type="text" 
                                  value={opt}
                                  onChange={e => {
                                    const newOpts = [...(field.options || [])];
                                    newOpts[optIdx] = e.target.value;
                                    updateField(field.id, { options: newOpts });
                                  }}
                                  className="flex-1 bg-white border border-slate-100 rounded-lg px-3 py-1 text-sm text-slate-600 focus:ring-1 focus:ring-emerald-500 outline-none"
                                />
                                <button 
                                  onClick={() => {
                                    const newOpts = (field.options || []).filter((_, i) => i !== optIdx);
                                    updateField(field.id, { options: newOpts });
                                  }}
                                  className="text-slate-300 hover:text-red-400"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                            <button 
                              onClick={() => updateField(field.id, { options: [...(field.options || []), 'Nova Opção'] })}
                              className="text-xs font-bold text-emerald-600 hover:underline"
                            >
                              + Adicionar Opção
                            </button>
                          </div>
                        )}
                      </div>
                      <button 
                        onClick={() => removeField(field.id)}
                        className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {currentForm.campos?.length === 0 && (
                <div className="text-center py-12 border-2 border-dashed border-slate-100 rounded-3xl">
                  <FileText className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                  <p className="text-slate-400">Seu formulário está vazio. Adicione campos ao lado.</p>
                </div>
              )}

              <div className="flex justify-between">
              <button 
                onClick={() => {
                  setIsCreating(false);
                  setIsPreviewing(false);
                }}
                className="px-8 py-3 text-slate-500 font-bold hover:text-slate-700"
              >
                Cancelar
              </button>
              <button 
                onClick={handleSave}
                disabled={!currentForm.nome || currentForm.campos?.length === 0 || saving}
                className="bg-emerald-600 text-white px-10 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" /> Salvar Modelo
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Toolbox */}
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
              <h3 className="font-display font-bold text-slate-900 mb-6">Tipos de Campo</h3>
              <div className="grid grid-cols-1 gap-3">
                {fieldTypes.map(ft => (
                  <button
                    key={ft.type}
                    onClick={() => addField(ft.type as any)}
                    className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-4 hover:bg-emerald-50 hover:border-emerald-100 group transition-all"
                  >
                    <div className="p-2 bg-white rounded-xl shadow-sm group-hover:text-emerald-600 transition-colors">
                      <ft.icon className="w-5 h-5" />
                    </div>
                    <span className="font-bold text-slate-700 group-hover:text-emerald-700">{ft.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )
    ) : loading ? (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-12 h-12 text-emerald-600 animate-spin mb-4" />
        <p className="text-slate-500 font-medium">Carregando modelos...</p>
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {forms.map(form => (
            <div key={form.id} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all group">
              <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 mb-6">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-display font-bold text-slate-900 mb-2">{form.nome}</h3>
              <p className="text-sm text-slate-500 mb-6 line-clamp-2">{form.descricao}</p>
              <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                <span className="text-xs font-bold text-slate-400 uppercase">{form.campos.length} campos</span>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => handleDelete(form.id)}
                    className="text-red-400 hover:text-red-600 p-1 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleEdit(form)}
                    className="text-emerald-600 font-bold text-sm hover:underline"
                  >
                    Editar
                  </button>
                </div>
              </div>
            </div>
          ))}
          {forms.length === 0 && (
            <div className="col-span-full py-20 text-center">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <FileText className="w-10 h-10 text-slate-300" />
              </div>
              <h3 className="text-xl font-display font-bold text-slate-900 mb-2">Nenhum formulário criado</h3>
              <p className="text-slate-500 mb-8">Comece criando seu primeiro modelo de anamnese personalizada.</p>
              <button 
                onClick={() => setIsCreating(true)}
                className="bg-emerald-600 text-white px-8 py-3 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-200"
              >
                Criar Primeiro Modelo
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
