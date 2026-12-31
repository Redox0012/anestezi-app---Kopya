import { ageYears } from '../../DrugKnowledge.js';
import { isMale } from '../../utils/clinicalText.js';

export const STEPS = [
  { id: 'anamnesis', label: 'Anamnez' },
  { id: 'induction', label: 'İndüksiyon' },
  { id: 'maintenance', label: 'İdame' },
  { id: 'emergence', label: 'Uyandırma' },
  { id: 'review', label: 'Değerlendirme' },
];

export const EMPTY_INTAKE = {
  solid: '', clear: '', smoking: '', medications: '', allergies: '', anesthesia: '', history: '',
};

export const INTERVIEW_QUESTIONS = [
  { id: 'solid', field: 'solid', prompt: 'En son ne zaman katı bir şey yediniz?', cue: 'Not: Katı gıda için genelde ≥6 saat (yağlı yemekte 8 saat) açlık beklenir.' },
  { id: 'clear', field: 'clear', prompt: 'En son ne zaman su veya başka bir sıvı içtiniz?', cue: 'Not: Berrak sıvı için ≥2 saat yeterlidir; diyabet, gebelik ve obezitede mide boşalması gecikebilir.' },
  { id: 'smoking', field: 'smoking', prompt: 'Sigara, elektronik sigara veya nikotin kullanıyor musunuz?', cue: 'Not: Sigara öksürük, bronkospazm ve yara iyileşmesi sorunlarını artırır.' },
  { id: 'medications', field: 'medications', prompt: 'Düzenli kullandığınız ilaçlar veya bugün aldıklarınız var mı?', cue: 'Not: Antikoagülan, antihipertansif ve diyabet ilaçlarının son alım zamanı sorgulanır.' },
  { id: 'allergies', field: 'allergies', prompt: 'İlaçlara, latekse veya başka bir şeye alerjiniz var mı; nasıl tepki veriyorsunuz?', cue: 'Not: Alerji tipi (gerçek alerji mi yan etki mi) ve şiddeti sorgulanır; lateks/penisilin öyküsü ilaç ve malzeme seçimini etkiler.' },
  { id: 'anesthesia', field: 'anesthesia', prompt: 'Daha önce anestezi aldınız mı; sizde bir sorun olmuş muydu?', cue: 'Not: Önceki anestezide bulantı, zor entübasyon, malign hipertermi ve ailede benzer öykü sorulur.' },
  { id: 'history', field: 'history', prompt: 'Önemli bir hastalığınız veya son dönemde yaşadığınız bir sağlık sorunu var mı?', cue: 'Not: Kalp, akciğer, böbrek, karaciğer ve uyku apnesi öyküsü ASA sınıfını ve anestezi planını belirler.' },
];

export const MEDICATION_PHASES = {
  induction: ['İndüksiyon', 'Kas gevşetici'],
  maintenance: ['İdame', 'Analjezi', 'Rejyonal', 'Kas gevşetici'],
  emergence: ['Antagonizma', 'Postop profilaksi'],
};

export const REQUIRED_CHECKS = [
  ['Katı gıda zamanı', (state) => Boolean(state.intake.solid.trim())],
  ['Berrak sıvı zamanı', (state) => Boolean(state.intake.clear.trim())],
  ['Sigara/nikotin öyküsü', (state) => Boolean(state.intake.smoking)],
  ['Düzenli ilaçlar', (state) => Boolean(state.intake.medications.trim())],
  ['Alerjiler ve reaksiyon', (state) => Boolean(state.intake.allergies.trim())],
  ['Önceki anestezi öyküsü', (state) => Boolean(state.intake.anesthesia.trim())],
  ['Ek hastalıklar ve önemli öykü', (state) => Boolean(state.intake.history.trim())],
  ['Preoksijenasyon planı', (state) => Boolean(state.preoxygenation)],
  ['Havayolu planı', (state) => Boolean(state.airway)],
  ['EKG, SpO₂ ve tansiyon monitörleri', (state) => state.sensors.ecg && state.sensors.spo2 && state.sensors.nibp],
  ['Pozisyon ve damar erişimi', (state) => Boolean(state.position && state.access)],
  ['Sıvı hızı kaydı', (state) => Boolean(state.fluidRate)],
  ['Isı ve kan hazırlığı kararı', (state) => Boolean(state.warm && state.blood)],
  ['Nöromüsküler izlem planı', (state) => Boolean(state.neuromuscularMonitoring)],
  ['Uyandırma/havayolu planı', (state) => Boolean(state.wakePlan)],
  ['Postop teslim/izlem alanı', (state) => Boolean(state.postopDestination)],
];

export const INTENTS = [
  ['allergies', /alerji|alerjik|lateks|penisilin|reaksiyon|kaşıntı/i],
  ['smoking', /sigara|tütün|nikotin|içki|alkol/i],
  ['anesthesia', /anestezi|narkoz|bayıl|önceki ameliyat|daha önce.*ameliyat|ameliyat.*daha önce/i],
  ['medications', /ilaç|hap\b|kan sulandır|aspirin/i],
  ['solid', /yemek|yedi|yeme|kahvaltı|katı|açlık|aç mı|\baç\b/i],
  ['clear', /\bsu\b|sıvı|içti|çay|içecek/i],
  ['history', /hastalık|rahatsızlık|şikayet|şikâyet|kronik|kalp|şeker|tansiyon|astım|sağlık|öykü|geçmiş/i],
];

export const defaultVentSettings = (patient) => {
  const age = ageYears(patient.age);
  const rate = age < 1 ? 32 : age < 5 ? 24 : age < 12 ? 18 : 12;
  const male = isMale(patient.sex);
  const weight = age < 12 ? patient.weight : Math.max(40, (male ? 50 : 45.5) + 0.91 * (patient.height - 152.4));
  return { mode: 'VCV', rate, vt: Math.round(weight * 7), inspiratoryPressure: 15, peep: 5, fio2: 50, ie: 2, fgf: 3, sevo: 0 };
};

export const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];
