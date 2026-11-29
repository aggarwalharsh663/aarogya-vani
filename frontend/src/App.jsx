import React, { useState } from 'react';
import { LandingScreen } from './screens/LandingScreen';
import { NurseScreen } from './screens/NurseScreen';
import { PatientVoiceScreen } from './screens/PatientVoiceScreen';
import { DoctorScreen } from './screens/DoctorScreen';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('landing');
  const [selectedLanguage, setSelectedLanguage] = useState('hi');
  const [isSampleMode, setIsSampleMode] = useState(false);
  const [sampleKey, setSampleKey] = useState('hindiFever');
  const [urgentSessions, setUrgentSessions] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [activeSessionMeta, setActiveSessionMeta] = useState(null);

  const handleStartDemo = (role) => {
    setCurrentScreen(role === 'doctor' ? 'doctor' : 'nurse');
  };

  const handleSelectSample = (key) => {
    setSampleKey(key);
    setIsSampleMode(true);
    setActiveSessionMeta(null);
    setSelectedLanguage(key === 'tamilEmergency' ? 'ta' : 'hi');
    setCurrentScreen('patientVoice');
  };

  const handleStartPatientIntake = (language, sessionMeta = null) => {
    setSelectedLanguage(language);
    setIsSampleMode(false);
    setActiveSessionMeta(sessionMeta);
    setCurrentScreen('patientVoice');
  };

  const handleUrgentAlert = (alertData) => {
    setUrgentSessions((prev) => [alertData, ...prev]);
  };

  const handlePatientComplete = (summary) => {
    setSummaries((prev) => [summary, ...prev]);
    setCurrentScreen('doctor');
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', color: '#1e293b', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <header style={{ backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0', padding: '0.75rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }} onClick={() => setCurrentScreen('landing')}>
          <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#0284c7', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
            अ
          </div>
          <strong style={{ fontSize: '1.2rem', color: '#0f172a' }}>Aarogya Vani (आरोग्य वाणी)</strong>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => setCurrentScreen('landing')}
            style={{ padding: '0.4rem 0.8rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: currentScreen === 'landing' ? '#e2e8f0' : '#ffffff', cursor: 'pointer' }}
          >
            Landing
          </button>
          <button
            onClick={() => setCurrentScreen('nurse')}
            style={{ padding: '0.4rem 0.8rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: currentScreen === 'nurse' ? '#e2e8f0' : '#ffffff', cursor: 'pointer' }}
          >
            Nurse
          </button>
          <button
            onClick={() => setCurrentScreen('doctor')}
            style={{ padding: '0.4rem 0.8rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: currentScreen === 'doctor' ? '#e2e8f0' : '#ffffff', cursor: 'pointer' }}
          >
            Doctor
          </button>
        </div>
      </header>

      <main style={{ padding: '1rem 0' }}>
        {currentScreen === 'landing' && (
          <LandingScreen
            onStartDemo={handleStartDemo}
            onSelectSamplePatient={handleSelectSample}
          />
        )}
        {currentScreen === 'nurse' && (
          <NurseScreen
            urgentSessions={urgentSessions}
            onStartIntake={handleStartPatientIntake}
            onViewDoctorScreen={() => setCurrentScreen('doctor')}
          />
        )}
        {currentScreen === 'patientVoice' && (
          <PatientVoiceScreen
            language={selectedLanguage}
            isSample={isSampleMode}
            sampleKey={sampleKey}
            sessionMeta={activeSessionMeta}
            onUrgentAlert={handleUrgentAlert}
            onComplete={handlePatientComplete}
            onBackToNurse={() => setCurrentScreen('nurse')}
          />
        )}
        {currentScreen === 'doctor' && (
          <DoctorScreen
            summaries={summaries}
            onBackToNurse={() => setCurrentScreen('nurse')}
          />
        )}
      </main>
    </div>
  );
}
