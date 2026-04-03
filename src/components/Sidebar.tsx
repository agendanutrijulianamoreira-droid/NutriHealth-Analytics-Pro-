import { Profile } from '../types';
import { 
  LayoutDashboard, Users, Sparkles, FileText, Settings, LogOut, Heart 
} from 'lucide-react';

interface SidebarProps {
  profile: Profile;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
}

export default function Sidebar({ profile, activeTab, setActiveTab, onLogout }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pacientes', label: 'Pacientes', icon: Users },
    { id: 'parecer', label: 'Parecer IA', icon: Sparkles },
    { id: 'formularios', label: 'Formulários', icon: FileText },
    { id: 'configuracoes', label: 'Configurações', icon: Settings },
  ];

  return (
    <aside 
      className="w-72 h-screen flex flex-col no-print"
      style={{ 
        background: `linear-gradient(to bottom, ${profile.tema.secondary}, ${profile.tema.primaryDark})` 
      }}
    >
      {/* Header */}
      <div className="p-8 flex items-center gap-3">
        <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-sm">
          <Heart className="w-6 h-6 text-white fill-white/20" />
        </div>
        <div>
          <h1 className="text-xl font-display font-bold text-white leading-tight">
            {profile.nomeConsultorio || 'NutriHealth'}
          </h1>
          <p className="text-white/50 text-xs font-medium tracking-wider uppercase">Analytics Pro</p>
        </div>
      </div>

      {/* Profile Summary */}
      <div className="px-8 py-6 border-y border-white/10">
        <div className="flex items-center gap-4">
          <img 
            src={profile.foto || 'https://picsum.photos/seed/doctor/200'} 
            className="w-12 h-12 rounded-full object-cover border-2 border-white/20" 
          />
          <div className="overflow-hidden">
            <h3 className="text-white font-bold text-sm truncate">{profile.nome}</h3>
            <p className="text-white/60 text-xs truncate">{profile.crn}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-8 space-y-2">
        {menuItems.map(item => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 ${
              activeTab === item.id 
                ? 'bg-white/10 text-white shadow-lg backdrop-blur-md' 
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <item.icon className={`w-5 h-5 ${activeTab === item.id ? 'text-white' : 'text-white/40'}`} />
            <span className="font-medium">{item.label}</span>
            {activeTab === item.id && (
              <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_white]" />
            )}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-6">
        <button 
          onClick={onLogout}
          className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-white/60 hover:text-white hover:bg-white/5 transition-all"
        >
          <LogOut className="w-5 h-5 text-white/40" />
          <span className="font-medium">Sair da Conta</span>
        </button>
      </div>
    </aside>
  );
}
