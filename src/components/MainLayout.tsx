import { useState, Dispatch, SetStateAction } from 'react';
import { Profile } from '../types';
import Sidebar from './Sidebar';
import Dashboard from './Dashboard';
import Patients from './Patients';
import AIPipeline from './AIPipeline';
import FormBuilder from './FormBuilder';
import Settings from './Settings';
import PatientDetail from './PatientDetail';

interface MainLayoutProps {
  profile: Profile;
  onLogout: () => void;
  setProfile: Dispatch<SetStateAction<Profile | null>>;
}

export default function MainLayout({ profile, onLogout, setProfile }: MainLayoutProps) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [shouldOpenAddPatient, setShouldOpenAddPatient] = useState(false);

  const renderContent = () => {
    if (selectedPatientId) {
      return (
        <PatientDetail 
          patientId={selectedPatientId} 
          onBack={() => setSelectedPatientId(null)} 
          onStartAI={(id) => {
            setSelectedPatientId(null);
            setActiveTab('parecer');
          }}
        />
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard 
            profile={profile} 
            onSelectPatient={setSelectedPatientId} 
            setActiveTab={(tab, openModal) => {
              setActiveTab(tab);
              if (tab === 'pacientes' && openModal) setShouldOpenAddPatient(true);
            }} 
          />
        );
      case 'pacientes':
        return (
          <Patients 
            onSelectPatient={setSelectedPatientId} 
            initialIsAdding={shouldOpenAddPatient}
            onCloseAdd={() => setShouldOpenAddPatient(false)}
          />
        );
      case 'parecer':
        return <AIPipeline profile={profile} onComplete={() => setActiveTab('dashboard')} />;
      case 'formularios':
        return <FormBuilder />;
      case 'configuracoes':
        return <Settings profile={profile} onLogout={onLogout} setProfile={setProfile} />;
      default:
        return (
          <Dashboard 
            profile={profile} 
            onSelectPatient={setSelectedPatientId} 
            setActiveTab={(tab, openModal) => {
              setActiveTab(tab);
              if (tab === 'pacientes' && openModal) setShouldOpenAddPatient(true);
            }} 
          />
        );
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar 
        profile={profile} 
        activeTab={activeTab} 
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setSelectedPatientId(null);
        }} 
        onLogout={onLogout} 
      />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8 max-w-7xl mx-auto">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
