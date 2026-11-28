import React, { useState, useEffect } from 'react';
import { Button, MicButton, Card } from '../ui';
import { useSpeech } from '../voice/useSpeech';

export function PatientVoiceScreen({ language = 'hi', isSample = false, sampleKey = 'hindiFever', onComplete, onUrgentAlert, onBackToNurse }) {
  const [currentPrompt, setCurrentPrompt] = useState(
    language === 'ta'
      ? 'வணக்கம். உங்களுக்கு என்ன பிரச்சனை அல்லது உடல் உபாதை என்று கூறுங்கள்.'
      : 'नमस्ते। मुझे बताइए कि आपको क्या परेशानी हो रही है?'
  );
  const [liveTranscript, setLiveTranscript] = useState('');
  const [questionCount, setQuestionCount] = useState(1);
  const [isUrgent, setIsUrgent] = useState(false);
  const [urgentText, setUrgentText] = useState('');
  const [showTypingFallback, setShowTypingFallback] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const [summaryState, setSummaryState] = useState(null);

  const {
    isListening,
    transcript,
    failureCount,
    startListening,
    stopListening,
    speakText,
    enableOfflineMode
  } = useSpeech({
    language,
    onResult: (text, confidence) => {
      handlePatientSpeech(text);
    },
    onSilenceTimeout: () => {
      const silenceReprompt = language === 'ta'
        ? 'உங்களால் கேட்க முடிகிறதா? உங்களுக்கு என்ன சிரமம் என்று கூறுங்கள்.'
        : 'क्या आप सुन पा रहे हैं? कृपया बताएं कि आपको क्या तकलीफ है।';
      speakText(silenceReprompt, language);
    },
    onError: (err, count) => {
      if (count >= 2) {
        setShowTypingFallback(true);
      }
    }
  });

  useEffect(() => {
    if (isSample) {
      enableOfflineMode(sampleKey);
    }
    // Speak greeting aloud
    speakText(currentPrompt, language);
  }, []);

  const handlePatientSpeech = (text) => {
    setLiveTranscript(text);

    // Simple Red-flag detection for UI
    const lower = text.toLowerCase();
    const isRedFlag = /chest|chhati|seene|nenju|breathing|saans|moochu|faint|behosh|bleeding|khoon/.test(lower);

    if (isRedFlag && /pain|dard|vali|sweat|pasina|takleef|gir|blood|heavy/.test(lower)) {
      setIsUrgent(true);
      const alertMsg = language === 'ta'
        ? 'தயவுசெய்து உடனடியாக செவிலியரிடம் (Nurse) தெரிவியுங்கள்.'
        : 'कृपया तुरंत नर्स को बताएं। यह आपातकालीन लक्षण हो सकता है।';
      setUrgentText(alertMsg);
      speakText(alertMsg, language);
      if (onUrgentAlert) {
        onUrgentAlert({ reason: text, tokenNumber: 'A-102' });
      }
      return;
    }

    if (questionCount < 4) {
      const nextQ = language === 'ta'
        ? 'இந்த சிரமம் எத்தனை நாட்களாக உள்ளது?'
        : 'यह तकलीफ कितने दिनों या घंटों से है?';
      setCurrentPrompt(nextQ);
      setQuestionCount(prev => prev + 1);
      speakText(nextQ, language);
    } else {
      // Build summary confirmation
      const summary = {
        tokenNumber: 'A-101',
        chiefComplaint: text,
        duration: '2 days',
        severity: 'Moderate',
        language
      };
      setSummaryState(summary);
      const confirmReadback = language === 'ta'
        ? 'நீங்கள் கூறிய விவரங்கள் சரியானவையா என்று உறுதிப்படுத்தவும்.'
        : 'आपने जो जानकारी दी है, क्या यह सही है? कृपया पुष्टि करें।';
      speakText(confirmReadback, language);
    }
  };

  return (
    <div style={{ maxWidth: '650px', margin: '0 auto', padding: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <span style={{ fontSize: '1rem', fontWeight: 'bold', color: '#0284c7' }}>
          Aarogya Vani Intake ({language === 'ta' ? 'தமிழ்' : 'हिन्दी'})
        </span>
        <button
          onClick={onBackToNurse}
          style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', textDecoration: 'underline' }}
        >
          Nurse Control
        </button>
      </div>

      {isUrgent ? (
        <Card isUrgent={true} title="EMERGENCY ALERT / आपातकालीन">
          <p style={{ fontSize: '1.4rem', fontWeight: 'bold', color: '#b91c1c', margin: '1rem 0' }}>
            {urgentText}
          </p>
          <p style={{ fontSize: '1.1rem', color: '#334155' }}>
            Please notify the nurse immediately. Doctor is being alerted.
          </p>
          <Button variant="danger" size="xl" fullWidth={true} onClick={onBackToNurse}>
            Hand back to Nurse (नर्स को दें)
          </Button>
        </Card>
      ) : summaryState ? (
        <Card title="Confirm Information / पुष्टि करें">
          <p style={{ fontSize: '1.25rem', color: '#1e293b', marginBottom: '1.5rem' }}>
            {language === 'ta'
              ? 'விவரங்கள்: பிரச்சனை மற்றும் அறிகுறிகள் பதிவு செய்யப்பட்டன. தகவல் சரியானதா?'
              : 'विवरण: समस्या और लक्षण दर्ज किए गए हैं। क्या यह जानकारी सही है?'}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Button
              variant="success"
              size="xl"
              onClick={() => onComplete && onComplete(summaryState)}
            >
              {language === 'ta' ? 'ஆம் (YES)' : 'हाँ (YES)'}
            </Button>
            <Button
              variant="danger"
              size="xl"
              onClick={() => {
                setSummaryState(null);
                setQuestionCount(1);
              }}
            >
              {language === 'ta' ? 'இல்லை (NO)' : 'नहीं (NO)'}
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <div style={{ textAlign: 'center', margin: '1rem 0' }}>
            <h2 style={{ fontSize: '1.5rem', color: '#1e293b', lineHeight: '1.4' }}>
              {currentPrompt}
            </h2>
          </div>

          <MicButton
            isListening={isListening}
            onClick={isListening ? stopListening : startListening}
            label={language === 'ta' ? 'பேச தொடவும்' : 'बोलने के लिए दबाएं'}
          />

          <div style={{ backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '12px', minHeight: '60px', marginTop: '1rem', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '0.25rem' }}>
              Live Transcript (सीधा अनुवाद):
            </span>
            <span style={{ fontSize: '1.1rem', color: '#1e293b', fontWeight: '500' }}>
              {liveTranscript || transcript || '...'}
            </span>
          </div>

          {showTypingFallback && (
            <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: '#fef3c7', borderRadius: '12px' }}>
              <p style={{ margin: '0 0 0.5rem 0', fontWeight: 'bold', color: '#92400e' }}>
                Nurse-Assisted Typing Fallback (आवाज पहचान में समस्या होने पर):
              </p>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  value={typedInput}
                  onChange={(e) => setTypedInput(e.target.value)}
                  placeholder="Nurse can type patient words here..."
                  style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', border: '1px solid #d97706' }}
                />
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    if (typedInput.trim()) {
                      handlePatientSpeech(typedInput);
                      setTypedInput('');
                    }
                  }}
                >
                  Submit
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
