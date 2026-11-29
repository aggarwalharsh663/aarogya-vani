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

  const handleLogout = () => {
    clearAuthSession();
    setActiveSessionMeta(null);
    setCurrentScreen('landing');
  };

  const { user } = getAuthSession();
  // Developer / station nav appears ONLY on Landing when not in an active patient session
  const showLandingHeader = currentScreen === 'landing';

  return (
    <div style={{ minHeight: '100vh', color: COLORS.textPrimary, fontFamily: TYPE_SCALE.fontFamily }}>
      {showLandingHeader && (
        <header
          style={{
            backgroundColor: 'rgba(255, 254, 250, 0.92)',
            borderBottom: `1px solid ${COLORS.borderCard}`,
            padding: '0.85rem 1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: COLORS.primary,
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '800',
                fontFamily: TYPE_SCALE.displayFontFamily,
                boxShadow: `0 3px 0 ${COLORS.primaryLip}`
              }}
            >
              अ
            </div>
            <strong style={{ fontSize: '1.2rem', color: COLORS.textPrimary, fontFamily: TYPE_SCALE.displayFontFamily }}>
              Aarogya Vani <span style={{ fontWeight: '600', color: COLORS.primary }}>• आरोग्य वाणी</span>
            </strong>
          </div>
          {!activeSessionMeta && (
            <nav aria-label="Quick navigation" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setCurrentScreen('landing')}
                style={{
                  minHeight: '40px',
                  padding: '0.4rem 0.9rem',
                  borderRadius: '10px',
                  border: `1px solid ${COLORS.borderCard}`,
                  background: COLORS.marigoldBg,
                  color: COLORS.marigoldText,
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => setCurrentScreen('nurse')}
                style={{
                  minHeight: '40px',
                  padding: '0.4rem 0.9rem',
                  borderRadius: '10px',
                  border: `1px solid ${COLORS.borderCard}`,
                  background: COLORS.bgCard,
                  color: COLORS.textPrimary,
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Nurse Desk
              </button>
              <button
                type="button"
                onClick={() => setCurrentScreen('doctor')}
                style={{
                  minHeight: '40px',
                  padding: '0.4rem 0.9rem',
                  borderRadius: '10px',
                  border: `1px solid ${COLORS.borderCard}`,
                  background: COLORS.bgCard,
                  color: COLORS.textPrimary,
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Doctor Desk
              </button>
            </nav>
          )}
        </header>
      )}

      <main>
        {currentScreen === 'landing' && (
          <LandingScreen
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
            language={selectedLanguage}
            isSample={isSampleMode}
            sampleKey={sampleKey}
            sessionMeta={activeSessionMeta}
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
