// Hastanın anlık fizyolojisi ve ilaç konsantrasyonlarından dinamik pupilla çapı ve ışık refleksi hesaplar.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function computePupilState(snap) {
  const ce = snap?.ce || {};
  const bis = snap?.bis ?? 45;
  const mac = snap?.mac ?? 0;
  const spo2 = snap?.spo2 ?? 98;
  const map = snap?.map ?? 85;
  const sym = snap?.S ?? 1;
  const arrest = Boolean(snap?.arrest);

  // Opioid etkisi (fentanil, remifentanil, morfin, alfentanil)
  const opioidLoad =
    (ce.fentanyl || 0) * 0.45 +
    (ce.remifentanil || 0) * 0.4 +
    (ce.morphine || 0) * 0.04 +
    (ce.alfentanil || 0) * 0.015;

  const atropineLoad = (ce.atropine || 0) * 22;

  // Ağır hipoksi veya arrest -> fiks dilate midriyazis
  if (arrest || spo2 < 78 || map < 35) {
    return {
      baseMm: 7.4,
      lightMm: 7.4,
      reflex: 'Yanıtsız (Fiks)',
      stateLabel: 'Ağır Hipoksi / Arrest Midriyazisi',
      tone: 'critical',
      note: 'Şiddetli hipoksi/hipoperfüzyon nedeniyle pupillalar dilate ve ışık refleksi kaybolmuş.',
    };
  }

  // Atropin veya aşırı sempatik deşarj -> midriyazis
  if (atropineLoad > 0.35 || sym > 1.55) {
    const base = clamp(5.8 + Math.min(1.6, atropineLoad * 1.1 + Math.max(0, sym - 1.5) * 1.2), 5.6, 7.6);
    const constrict = atropineLoad > 0.5 ? 0.2 : 0.7;
    return {
      baseMm: Number(base.toFixed(1)),
      lightMm: Number(Math.max(4.8, base - constrict).toFixed(1)),
      reflex: atropineLoad > 0.5 ? 'Çok Zayıf / Yanıtsız' : 'Zayıf',
      stateLabel: atropineLoad > 0.5 ? 'Antikolinerjik Midriyazis' : 'Yüksek Sempatik Deşarj',
      tone: 'warn',
      note: atropineLoad > 0.5
        ? 'Atropin muskarinik blokajı nedeniyle pupillalar geniş ve ışık yanıtı baskılanmış.'
        : 'Yoğun sempatik aktivasyon pupillaları genişletiyor.',
    };
  }

  // Opioid etkisi -> miyozis
  if (opioidLoad > 0.45) {
    const base = clamp(3.2 - Math.min(1.2, opioidLoad * 0.55), 1.9, 3.2);
    const light = clamp(base - 0.35, 1.7, 2.8);
    return {
      baseMm: Number(base.toFixed(1)),
      lightMm: Number(light.toFixed(1)),
      reflex: 'Zayıf (Miyotik)',
      stateLabel: 'Opioid Miyozisi',
      tone: 'info',
      note: 'Opioid Edinger-Westphal çekirdeğini uyararak belirgin miyozis oluşturur.',
    };
  }

  // Derin anestezi
  if (bis < 45 || mac > 0.9) {
    const base = clamp(3.5 - Math.max(0, 45 - bis) * 0.02, 2.7, 3.6);
    const light = clamp(base - 0.65, 2.1, 3.0);
    return {
      baseMm: Number(base.toFixed(1)),
      lightMm: Number(light.toFixed(1)),
      reflex: 'Zayıf / Yavaş',
      stateLabel: 'Derin Anestezi',
      tone: 'ok',
      note: 'Yeterli anestezi derinliğinde pupillalar orta-küçük boyutta ve ışık yanıtı yavaştır.',
    };
  }

  // Yüzeyel anestezi / ağrı
  if (bis > 65 || sym > 1.18) {
    const base = clamp(4.5 + Math.max(0, bis - 65) * 0.04 + Math.max(0, sym - 1.18) * 1.2, 4.4, 6.1);
    const light = clamp(base - 1.7, 2.5, 4.0);
    return {
      baseMm: Number(base.toFixed(1)),
      lightMm: Number(light.toFixed(1)),
      reflex: 'Canlı',
      stateLabel: 'Yüzeyel Anestezi / Ağrı Yanıtı',
      tone: 'warn',
      note: 'Yüzeyel anestezide sempatik yanıtla pupillalar büyür ve ışık refleksi canlıdır.',
    };
  }

  // Normal dengeli anestezi
  return {
    baseMm: 3.8,
    lightMm: 2.6,
    reflex: 'Canlı',
    stateLabel: 'Dengeli Anestezi',
    tone: 'ok',
    note: 'Pupillalar izokorik, orta boyutta ve ışık refleksi korunmuştur.',
  };
}
