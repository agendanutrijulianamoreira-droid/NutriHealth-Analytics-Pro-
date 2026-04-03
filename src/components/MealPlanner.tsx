import { MenuPlan, Meal, FoodItem } from '../types';
import { 
  Clock, Flame, Beef, Droplets, Wheat, 
  ChevronDown, ChevronUp, Plus, RefreshCw, 
  CheckCircle, AlertCircle, Save, Download
} from 'lucide-react';
import { useState } from 'react';

interface MealPlannerProps {
  menu: MenuPlan;
  onSave?: (menu: MenuPlan) => void;
  onExport?: (menu: MenuPlan) => void;
}

export default function MealPlanner({ menu, onSave, onExport }: MealPlannerProps) {
  const [activeMeal, setActiveMeal] = useState<string | null>(menu.refeicoes[0]?.id || null);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div>
          <h2 className="text-2xl font-display font-bold text-slate-900">{menu.titulo}</h2>
          <p className="text-sm text-slate-500">Esboço gerado com base no parecer clínico.</p>
        </div>
        <div className="flex gap-2">
          {onExport && (
            <button 
              onClick={() => onExport(menu)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-all"
            >
              <Download className="w-4 h-4" /> Exportar
            </button>
          )}
          {onSave && (
            <button 
              onClick={() => onSave(menu)}
              className="flex items-center gap-2 px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-emerald-200"
            >
              <Save className="w-4 h-4" /> Salvar Plano
            </button>
          )}
        </div>
      </div>

      {/* Resumo de Macros Totais */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MacroCard 
          label="Calorias" 
          value={menu.resumoGeral.totalKcal} 
          unit="kcal" 
          icon={<Flame className="text-orange-500" />} 
          color="bg-orange-50"
        />
        <MacroCard 
          label="Proteínas" 
          value={menu.resumoGeral.totalProteina} 
          unit="g" 
          icon={<Beef className="text-red-500" />} 
          color="bg-red-50"
        />
        <MacroCard 
          label="Gorduras" 
          value={menu.resumoGeral.totalLipidio} 
          unit="g" 
          icon={<Droplets className="text-amber-500" />} 
          color="bg-amber-50"
        />
        <MacroCard 
          label="Carbos" 
          value={menu.resumoGeral.totalCarboidrato} 
          unit="g" 
          icon={<Wheat className="text-emerald-500" />} 
          color="bg-emerald-50"
        />
      </div>

      {/* Lista de Refeições */}
      <div className="space-y-4">
        {menu.refeicoes.map((meal) => (
          <div 
            key={meal.id} 
            className={`bg-white rounded-3xl border transition-all overflow-hidden ${
              activeMeal === meal.id ? 'border-emerald-200 shadow-md ring-1 ring-emerald-50' : 'border-slate-100 hover:border-emerald-100'
            }`}
          >
            <button 
              onClick={() => setActiveMeal(activeMeal === meal.id ? null : meal.id)}
              className="w-full flex items-center justify-between p-6 text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-50 rounded-2xl flex flex-col items-center justify-center border border-slate-100">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span className="text-[10px] font-bold text-slate-600 leading-none mt-1">{meal.horario}</span>
                </div>
                <div>
                  <h3 className="font-display font-bold text-slate-900">{meal.nome}</h3>
                  <div className="flex items-center gap-3 mt-1 text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    <span className="flex items-center gap-1"><Flame className="w-3 h-3" /> {meal.totalMacros.kcal} kcal</span>
                    <span className="flex items-center gap-1"><Beef className="w-3 h-3" /> {meal.totalMacros.proteina}g P</span>
                    <span className="flex items-center gap-1"><Wheat className="w-3 h-3" /> {meal.totalMacros.carboidrato}g C</span>
                  </div>
                </div>
              </div>
              {activeMeal === meal.id ? <ChevronUp className="text-slate-300" /> : <ChevronDown className="text-slate-300" />}
            </button>

            {activeMeal === meal.id && (
              <div className="px-6 pb-6 pt-2 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="h-px bg-slate-50 mb-4" />
                <div className="space-y-3">
                  {meal.alimentos.map((food) => (
                    <FoodItemRow key={food.id} food={food} />
                  ))}
                </div>
                <div className="flex justify-start pt-4">
                  <button className="text-xs font-bold text-emerald-600 flex items-center gap-2 hover:bg-emerald-50 px-3 py-2 rounded-lg transition-all">
                    <Plus className="w-3 h-3" /> Adicionar Alimento
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function FoodItemRow({ food }: { food: FoodItem }) {
  const [showSubstitutes, setShowSubstitutes] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100 group transition-all hover:bg-white hover:border-emerald-100">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-200" />
          <div>
            <span className="text-sm font-bold text-slate-800">{food.nome}</span>
            <span className="text-xs text-slate-500 ml-2">— {food.quantidade}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-3 text-[10px] font-bold text-slate-400">
             <span>{food.macros.kcal} kcal</span>
             <span className="w-px h-2 bg-slate-200" />
             <span>{food.macros.proteina}g P</span>
          </div>
          <button 
            onClick={() => setShowSubstitutes(!showSubstitutes)}
            className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg border transition-all ${
              showSubstitutes 
                ? 'bg-emerald-500 text-white border-emerald-500' 
                : 'bg-white text-slate-500 border-slate-200 hover:border-emerald-500 hover:text-emerald-600'
            }`}
          >
            Substitutos
          </button>
        </div>
      </div>

      {showSubstitutes && (
        <div className="ml-8 grid grid-cols-1 md:grid-cols-2 gap-2 animate-in zoom-in-95 duration-200">
          {food.substitutos.map((sub) => (
            <div key={sub.id} className="flex items-center justify-between p-2.5 bg-white border border-dashed border-emerald-200 rounded-xl">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-3 h-3 text-emerald-400" />
                <span className="text-xs font-medium text-slate-700">{sub.nome}</span>
              </div>
              <span className="text-[10px] text-slate-400 font-bold">{sub.quantidade}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MacroCard({ label, value, unit, icon, color }: any) {
  return (
    <div className={`${color} p-4 rounded-3xl border border-white/50 shadow-sm`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</span>
        {icon}
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-xl font-display font-bold text-slate-900">{value}</span>
        <span className="text-[10px] font-bold text-slate-400 uppercase">{unit}</span>
      </div>
    </div>
  );
}
