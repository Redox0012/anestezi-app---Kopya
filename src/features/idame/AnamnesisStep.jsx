import { ArrowRight, CheckCircle2, MessageCircle, UserRound } from 'lucide-react';
import { getName } from '../../progress.js';
import { INTERVIEW_QUESTIONS } from './constants.js';
import { BloodGasCard } from './BloodGasCard.jsx';

export default function AnamnesisStep({
  bloodGas,
  hemoglobin,
  chatRef,
  interviewMessages,
  typing,
  chatInput,
  setChatInput,
  onSendQuestion,
  onAskPatient,
  onNext,
}) {
  return (
    <section className="idame-card idame-planner">
      <div className="idame-section-heading">
        <div><span className="idame-kicker">AŞAMA 1 · ANAMNEZ</span><h2><MessageCircle size={18} /> Hasta ile görüşme</h2></div>
        <span className="idame-learning-tag">{interviewMessages.length}/{INTERVIEW_QUESTIONS.length} soru</span>
      </div>
      <p className="idame-helper-copy">Hastaya kendi cümlenle soru yazabilir ya da hızlı sorulardan birini seçebilirsin. Aynı şeyi tekrar sorarsan hasta tekrar eder, anlamadığı şeyi tekrar sorar. Hasta yanıtları vakaya göre kurgudur.</p>
      <BloodGasCard bloodGas={bloodGas} hemoglobin={hemoglobin} />
      <section className="idame-interview" aria-label="Hasta görüşmesi">
        <div className="idame-chat-thread" role="log" aria-live="polite" ref={chatRef}>
          <div className="idame-chat-greeting">
            <UserRound size={17} />
            <p>{getName() ? `Merhaba ${getName()} hocam. Ameliyattan önce birkaç şey soracakmışsınız, buyurun.` : 'Merhaba doktor bey/hanım. Ameliyattan önce birkaç şey soracakmışsınız, buyurun.'}</p>
          </div>
          {interviewMessages.map((message) => (
            <div className="idame-chat-turn" key={message.id}>
              <div className="idame-chat-question"><strong>Anestezi ekibi</strong><p>{message.question}</p></div>
              <div className="idame-chat-answer"><strong>{message.speaker} · Hasta yanıtı</strong><p>{message.answer}</p><small>{message.cue}</small></div>
            </div>
          ))}
          {typing && <div className="idame-chat-turn"><div className="idame-chat-answer idame-typing"><span /><span /><span /></div></div>}
        </div>
        <div className="idame-chat-input">
          <input
            className="idame-input"
            value={chatInput}
            onChange={(event) => setChatInput(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') onSendQuestion(chatInput); }}
            placeholder="Kendi cümlenle yaz: “Nasılsınız?”, “Heyecanlı mısınız?”, “En son ne zaman yediniz?”"
            aria-label="Hastaya soru yaz"
          />
          <button type="button" className="idame-next-button" onClick={() => onSendQuestion(chatInput)} disabled={typing || !chatInput.trim()}>Sor</button>
        </div>
        <div className="idame-quick-prompts">
          <div className="idame-subheading"><h3>Hızlı soru komutları</h3><span>Bir soru seç</span></div>
          <div className="idame-prompt-grid">
            {INTERVIEW_QUESTIONS.map((question) => {
              const asked = interviewMessages.some((message) => message.id === question.id);
              return (
                <button type="button" key={question.id} className={asked ? 'asked' : ''} disabled={asked || typing} onClick={() => onAskPatient(question)}>
                  {asked ? <CheckCircle2 size={15} /> : <MessageCircle size={15} />}
                  {question.prompt}
                </button>
              );
            })}
          </div>
        </div>
      </section>
      <div className="idame-flow-actions">
        <span>Yanıtlar planlama aşamalarına aktarılır; vaka oturumu dışında saklanmaz.</span>
        <button type="button" className="idame-next-button" onClick={onNext}>İndüksiyona geç <ArrowRight size={16} /></button>
      </div>
    </section>
  );
}
