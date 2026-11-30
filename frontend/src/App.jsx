import React, { useState } from 'react';
import { LandingScreen } from './screens/LandingScreen';
import { NurseScreen } from './screens/NurseScreen';
import { PatientVoiceScreen } from './screens/PatientVoiceScreen';
import { DoctorScreen } from './screens/DoctorScreen';
import { clearAuthSession, getAuthSession } from './screens/apiClient';
import { COLORS, TYPE_SCALE } from './ui';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('landing');
  const [selectedLanguage, setSelectedLanguage] = useState('hi');
  const [isSampleMode, setIsSampleMode] = useState(false);
  const [sampleKey, setSampleKey] = useState('hindiFever');
  const [urgentSessions, setUrgentSessions] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [activeSessionMeta, setActiveSessionMeta] = useState(null);
  const [sessionNonce, setSessionNonce] = useState(1);
  const [liteMode, setLiteMode] = useState(false);

  const handleStartDemo = (role = 'nurse', language = null) => {
    if (language) {
      setSelectedLanguage(language);
      setIsSampleMode(false);
      setActiveSessionMeta(null);
      setSessionNonce(n => n + 1);
      setCurrentScreen('patientVoice');
      return;
    }
    setCurrentScreen(role === 'doctor' ? 'doctor' : 'nurse');
  };

  const handleSelectSample = (key) => {
    setSampleKey(key);
    setIsSampleMode(true);
    setActiveSessionMeta(null);
    setSelectedLanguage(key === 'tamilEmergency' ? 'ta' : 'hi');
    setSessionNonce(n => n + 1);
    setCurrentScreen('patientVoice');
  };

  const handleStartPatientIntake = (language, sessionMeta = null) => {
    setSelectedLanguage(language);
    setIsSampleMode(false);
    setActiveSessionMeta(sessionMeta);
    setSessionNonce(n => n + 1);
    setCurrentScreen('patientVoice');
  };

  const handleUrgentAlert = (alertData) => {
    setUrgentSessions((prev) => [alertData, ...prev]);
  };

  const handlePatientComplete = (summary) => {
    setSummaries((prev) => [summary, ...prev]);
    setCurrentScreen('doctor');
  };

  const handleLogout = () => {
    clearAuthSession();
    setActiveSessionMeta(null);
    setCurrentScreen('landing');
  };

  const { user } = getAuthSession();

  return (
    <div style={{ minHeight: '100vh', backgroundColor: COLORS.bgTable, color: COLORS.textPrimary, fontFamily: TYPE_SCALE.fontFamily }}>
      <main>
        {currentScreen === 'landing' && (
          <LandingScreen
            liteMode={liteMode}
            onToggleLiteMode={() => setLiteMode(prev => !prev)}
            onStartDemo={handleStartDemo}
            onSelectSamplePatient={handleSelectSample}
          />
        )}
        {currentScreen === 'nurse' && (
          <NurseScreen
            user={user}
            urgentSessions={urgentSessions}
            summaries={summaries}
            activeSession={activeSessionMeta}
            onStartIntake={handleStartPatientIntake}
            onViewDoctorScreen={() => setCurrentScreen('doctor')}
            onLogout={handleLogout}
          />
        )}
        {currentScreen === 'patientVoice' && (
          <PatientVoiceScreen
            key={sessionNonce}
            language={selectedLanguage}
            isSample={isSampleMode}
            sampleKey={sampleKey}
            sessionMeta={activeSessionMeta}
            liteMode={liteMode}
            onToggleLiteMode={() => setLiteMode(prev => !prev)}
            onUrgentAlert={handleUrgentAlert}
            onComplete={handlePatientComplete}
            onBackToNurse={() => {
              setActiveSessionMeta(null);
              setCurrentScreen('nurse');
            }}
          />
        )}
        {currentScreen === 'doctor' && (
          <DoctorScreen
            summaries={summaries}
            onBackToNurse={() => setCurrentScreen('nurse')}
            onLogout={handleLogout}
          />
        )}
      </main>
    </div>
  );
}
