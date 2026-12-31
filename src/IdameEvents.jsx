/* eslint-disable react-refresh/only-export-components -- olay verisi ve yardımcıları bileşenle aynı dosyada tutulur (yalnızca geliştirme sırasındaki hızlı yenilemeyi etkiler) */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Stethoscope, Syringe, Zap, CheckCircle2, Clock, Lightbulb, Search, Wind } from 'lucide-react';
import IdameMonitor from './IdameMonitor.jsx';
import { convert } from './DrugKnowledge.js';
import { parseLocalizedNumber } from './utils/numberInput.js';
import { sting, chime, buzz, applyClick, tickClick } from './monitorSound.js';

/* ---------- Ortak işlem havuzu ---------- */
const ACTIONS = {
  volatil_azalt: 'Volatil ajan dozunu azalt', volatil_artir: 'Volatil ajan dozunu artır', derinlik_artir: 'Anestezi derinliğini artır', uyaran_durdur: 'Cerrahi uyaranı / insüflasyonu durdur',
  sivi_hizli: 'Sıvı hızını artır', trendelenburg: 'Bacakları yükselt (Trendelenburg)', o2_100: '%100 O₂ ver', tup_pozisyon: 'Tüp/LMA pozisyonunu kontrol et',
  oskultasyon: 'Akciğerleri dinle (oskültasyon)', aspirasyon: 'Havayolunu aspire et', kan_hazir: 'Kan ürünü hazırla', cerraha_haber: 'Cerraha haber ver, kanamayı kontrol ettir',
  ventilasyon_artir: 'Dakika ventilasyonunu artır', ekspirasyon_uzat: 'Ekspirasyonu uzat (İ:E ≥ 1:3)', peep_artir: 'PEEP artır (≥ 8 cmH₂O)', recruitment: 'Akciğer açma manevrası (recruitment)',
  devre_kontrol: 'Devre ve soda lime kontrol et', tof_kontrol: 'TOF ile blok derinliğini kontrol et',
  isitma: 'Aktif ısıtma başlat', cpap: 'Çene itme + CPAP uygula', agri_kontrol: 'Ağrı / uyaran düzeyini değerlendir', hasta_sakinlestir: 'Hastayı sakinleştir, yönlendir',
  // dikkat dağıtıcılar (yanlış)
  ekstube: 'Hemen ekstübe et', sivi_kis: 'Sıvı hızını azalt', derinlik_azalt: 'Anesteziyi hızla yüzeyelleştir', bekle: 'Gözlemle, müdahale etme', pozisyon_degis: 'Hastayı yan çevir'
};
const WRONG = ['ekstube', 'sivi_kis', 'derinlik_azalt', 'bekle', 'pozisyon_degis'];

/* ---------- Olay tanımları ----------
 dev: hr/sys/dia taban değerin oranı, spo2/etco2/temp mutlak fark. steps: hepsi tamamlanınca olay çözülür.
 Her adımda birden fazla klinik olarak mantıklı çözüm (farklı ilaç sınıfları, sıvı, hızlı komut veya ventilatör ayarı) kabul edilir. */
const d = (n, unit, lo, hi) => ({ n, unit, lo, hi });
export const EVENTS = [
  { id: 'hypotension', phase: 'maintenance', title: 'Hipotansiyon', needsAirway: false,
    story: 'İdame sırasında kan basıncı ani düşüyor. Cerrahi sakin, belirgin kanama yok. Hasta sıcak ve derin anestezide.',
    cues: ['Tansiyon belirgin düştü', 'Nabız hafif arttı', 'SpO₂ ve EtCO₂ stabil'], dev: { hr: 0.1, sys: -0.32, dia: -0.3 },
    steps: [
      { vague: 'Tansiyonu destekle',
        drugs: [
          d('Efedrin', 'mg/kg', 0.05, 0.25), d('Fenilefrin', 'mcg/kg', 0.5, 2.5),
          d('Noradrenalin', 'mcg/kg', 0.05, 0.4), d('Noradrenalin', 'mcg/kg/dk', 0.02, 0.5),
          d('Adrenalin', 'mcg/kg', 0.05, 1.0), d('Vazopressin', 'U', 0.5, 4), d('Dopamin', 'mcg/kg/dk', 2, 20),
          d('Ringer Laktat', 'mL/kg', 5, 25), d('Plasma-Lyte / Isolyte', 'mL/kg', 5, 25), d('%0.9 NaCl (İzotonik SF)', 'mL/kg', 5, 25), d('Albümin %5 / %20', 'mL/kg', 3, 12),
        ],
        hint: 'Hızlı hemodinamik destek için tek bir yol yok: efedrin, fenilefrin, noradrenalin, adrenalin, vazopressin, dopamin veya hızlı sıvı (RL / Plasma-Lyte / SF / albümin) kullanabilirsin.',
        ok: 'Tansiyon yükselmeye başladı.' },
      { vague: 'Nedeni düzelt', actions: ['volatil_azalt', 'sivi_hizli', 'trendelenburg'],
        ventCheck: (v, b) => Number(v.sevo) <= Math.max(0, (Number(b?.sevo) || 0) - 0.5) && (Number(b?.sevo) || 0) > 0.2,
        hint: 'Neden genelde derin anestezi veya volüm açığı: vaporizatörden sevofluranı azaltmak/kapatmak, sıvıyı hızlandırmak ya da bacakları yükseltmek işe yarar.', ok: 'Neden ele alındı.' }],
    bad: ['Propofol', 'Fentanil', 'Midazolam', 'Nitrogliserin', 'Nitroprussid'] },
  { id: 'bradycardia', phase: 'maintenance', title: 'Bradikardi', needsAirway: false,
    story: 'Cerrah peritonu geriyor / göz ve karın traksiyonu yapıyor. Nabız hızla düşüyor, tansiyon yavaşça iniyor.',
    cues: ['Nabız belirgin düştü', 'Tansiyon hafif düştü', 'Vagal refleks düşündürüyor'], dev: { hr: -0.42, sys: -0.18, dia: -0.15 },
    steps: [
      { vague: 'Vagal uyarıyı kes', actions: ['uyaran_durdur'], hint: 'Önce tetikleyiciyi kes: cerrahi traksiyon ya da insüflasyon durdurulmalı.', ok: 'Vagal uyarı durdu.' },
      { vague: 'Nabzı yükselt',
        drugs: [
          d('Atropin', 'mg/kg', 0.005, 0.03), d('Glikopirolat', 'mcg/kg', 3, 10),
          d('Efedrin', 'mg/kg', 0.05, 0.25), d('Adrenalin', 'mcg/kg', 0.05, 1.5),
          d('Dopamin', 'mcg/kg/dk', 2, 20), d('Dobutamin', 'mcg/kg/dk', 2, 20),
        ],
        hint: 'Antikolinerjik (atropin / glikopirolat) veya sempatomimetik (efedrin / adrenalin / dopamin / dobutamin) nabzı toparlar.',
        ok: 'Nabız toparlanıyor.' }],
    bad: ['Neostigmin', 'Deksmedetomidin', 'Esmolol', 'Metoprolol', 'Labetalol'] },
  { id: 'tachycardia', phase: 'maintenance', title: 'Taşikardi', needsAirway: false,
    story: 'Cerrahi uyaran arttı, hastanın nabzı hızla yükseliyor. Ağrı, yüzeyel anestezi veya gizli volüm açığı olabilir.',
    cues: ['Nabız yüksek', 'Tansiyon hafif yüksek', 'Yüzeyel anestezi / ağrı olabilir'], dev: { hr: 0.45, sys: 0.15, dia: 0.12 },
    steps: [
      { vague: 'Nedeni ara', actions: ['agri_kontrol', 'derinlik_artir', 'volatil_artir', 'cerraha_haber', 'sivi_hizli'],
        ventCheck: (v, b) => Number(v.sevo) >= (Number(b?.sevo) || 0) + 0.5,
        hint: 'Taşikardide önce neden: ağrı, yüzeyel anestezi, kanama/hipovolemi veya hipoksi. Vaporizatörden sevofluranı artırabilir veya sıvıyı hızlandırabilirsin.', ok: 'Neden değerlendirildi.' },
      { vague: 'Nabzı kontrol et',
        drugs: [
          d('Fentanil', 'mcg/kg', 0.5, 2.5), d('Remifentanil', 'mcg/kg', 0.25, 1.2), d('Remifentanil', 'mcg/kg/dk', 0.05, 0.4), d('Morfin', 'mg/kg', 0.04, 0.15),
          d('Esmolol', 'mg/kg', 0.3, 1.5), d('Labetalol', 'mg/kg', 0.07, 0.35), d('Metoprolol', 'mg/kg', 0.015, 0.1),
          d('Propofol', 'mg/kg', 0.3, 1.5), d('Deksmedetomidin', 'mcg/kg', 0.2, 0.8), d('Sevofluran', '%', 1.2, 3.5), d('Amiodaron', 'mg/kg', 1.5, 5.5),
          d('Ringer Laktat', 'mL/kg', 5, 25), d('Plasma-Lyte / Isolyte', 'mL/kg', 5, 25), d('%0.9 NaCl (İzotonik SF)', 'mL/kg', 5, 25),
        ],
        hint: 'Birden fazla uygun yol var: analjezi (fentanil / remifentanil / morfin), beta-bloker (esmolol / labetalol / metoprolol), derinleştirme (propofol / sevofluran / deksmedetomidin), antiaritmik (amiodaron) veya hipovolemi şüphesinde sıvı bolusu.',
        ok: 'Nabız düşüyor.' }],
    bad: ['Atropin', 'Efedrin', 'Adrenalin'] },
  { id: 'hypertension', phase: 'maintenance', title: 'Hipertansiyon', needsAirway: false,
    story: 'Ağrılı cerrahi uyaran sırasında tansiyon yükseliyor. Hasta yüzeyel olabilir veya adrenerjik yanıt artmış olabilir.',
    cues: ['Tansiyon yüksek', 'Nabız hafif arttı'], dev: { hr: 0.2, sys: 0.35, dia: 0.3 },
    steps: [
      { vague: 'Derinlik ve ağrı', actions: ['derinlik_artir', 'volatil_artir', 'agri_kontrol'],
        ventCheck: (v, b) => Number(v.sevo) >= (Number(b?.sevo) || 0) + 0.5,
        hint: 'Önce anestezi derinliği ve analjezi yeterli mi diye bak; vaporizatörden sevofluranı veya derinliği artırabilirsin.', ok: 'Derinlik gözden geçirildi.' },
      { vague: 'Tansiyonu düşür',
        drugs: [
          d('Fentanil', 'mcg/kg', 0.5, 2.5), d('Remifentanil', 'mcg/kg', 0.25, 1.2), d('Remifentanil', 'mcg/kg/dk', 0.05, 0.4),
          d('Esmolol', 'mg/kg', 0.3, 1.5), d('Labetalol', 'mg/kg', 0.07, 0.4), d('Metoprolol', 'mg/kg', 0.015, 0.1),
          d('Nitrogliserin', 'mcg/kg', 0.5, 2.5), d('Nitrogliserin', 'mcg/kg/dk', 0.3, 5), d('Nitroprussid', 'mcg/kg/dk', 0.2, 5),
          d('Propofol', 'mg/kg', 0.3, 1.5), d('Deksmedetomidin', 'mcg/kg', 0.2, 0.8), d('Lidokain', 'mg/kg', 0.5, 1.8),
          d('Magnezyum Sülfat', 'mg/kg', 15, 60), d('Sevofluran', '%', 1.5, 3.8), d('Desfluran', '%', 4, 9),
        ],
        hint: 'Yalnızca esmolol değil! Analjezi/derinleştirme (fentanil, remifentanil, propofol, sevofluran, deksmedetomidin, lidokain), beta-bloker (esmolol, labetalol, metoprolol), vazodilatör (nitrogliserin, nitroprussid) veya magnezyum kullanılabilir.',
        ok: 'Tansiyon iniyor.' }],
    bad: ['Efedrin', 'Fenilefrin', 'Adrenalin', 'Noradrenalin'] },
  { id: 'desaturation', phase: 'maintenance', title: 'Desatürasyon', needsAirway: true,
    story: 'Cerrahi pozisyon değişti, SpO₂ düşmeye başladı. Havayolu basıncı artmış olabilir.',
    cues: ['SpO₂ düşüyor', 'Nabız arttı', 'Tüp kaymış / atelektazi olabilir'], dev: { hr: 0.2, sys: 0.05, spo2: -11 },
    steps: [
      { vague: 'Oksijenlen (FiO₂ / PEEP)', actions: ['o2_100', 'peep_artir', 'recruitment'],
        ventCheck: (v, b) => Number(v.fio2) >= 80 || Number(v.peep) >= Math.max(8, (Number(b?.peep) || 5) + 3),
        ventHint: 'Ventilatörü açıp FiO₂ ≥ %80 veya PEEP ≥ 8 cmH₂O yapabilirsin.',
        hint: 'Hipoksemide ilk adım %100 oksijen; ventilatörden FiO₂ artırabilir, PEEP yükseltebilir veya akciğer açma manevrası uygulayabilirsin.',
        ok: 'Oksijenasyon desteği artırıldı.' },
      { vague: 'Nedeni bul ve aç', actions: ['tup_pozisyon', 'oskultasyon', 'aspirasyon', 'recruitment'], hint: 'Tüp pozisyonu, iki akciğer sesi ve sekresyon kontrolü (DOPE mantığı) ya da recruitment.', ok: 'Neden bulundu ve düzeltildi.' }],
    bad: ['Rokuronyum (Esmeron)', 'Fentanil', 'Midazolam'] },
  { id: 'bleeding', phase: 'maintenance', title: 'Kanama / hipovolemi', needsAirway: false,
    story: 'Aspiratör hızla doluyor. Tansiyon düşüyor, nabız artıyor.',
    cues: ['Tansiyon düşük', 'Nabız yüksek', 'Aspiratörde belirgin kan'], dev: { hr: 0.35, sys: -0.3, dia: -0.25 },
    steps: [
      { vague: 'Hacmi ve perfüzyonu destekle',
        drugs: [
          d('Ringer Laktat', 'mL/kg', 8, 25), d('Plasma-Lyte / Isolyte', 'mL/kg', 8, 25), d('%0.9 NaCl (İzotonik SF)', 'mL/kg', 8, 25), d('Albümin %5 / %20', 'mL/kg', 4, 12),
          d('Fenilefrin', 'mcg/kg', 0.5, 2.5), d('Efedrin', 'mg/kg', 0.05, 0.25), d('Noradrenalin', 'mcg/kg', 0.05, 0.4), d('Noradrenalin', 'mcg/kg/dk', 0.02, 0.5),
          d('Adrenalin', 'mcg/kg', 0.05, 1.0), d('Vazopressin', 'U', 0.5, 4), d('Traneksamik asit', 'mg/kg', 8, 20),
        ],
        hint: 'Hızlı sıvı yükü (RL / Plasma-Lyte / SF / albümin), vazopressör desteği (fenilefrin / efedrin / noradrenalin / vazopressin) veya traneksamik asit kullanılabilir.',
        ok: 'Dolaşım hacmi destekleniyor.' },
      { vague: 'Kaynağı ve kanı yönet', actions: ['cerraha_haber', 'kan_hazir', 'sivi_hizli'], hint: 'Cerraha haber ver, kan ürünü hazırlat.', ok: 'Ekip bilgilendirildi, kan hazır.' }],
    bad: ['Propofol', 'Fentanil', 'Esmolol', 'Nitrogliserin'] },
  { id: 'bronchospasm', phase: 'maintenance', title: 'Bronkospazm', needsAirway: true,
    story: 'Havayolu basıncı yükseldi, ventilasyon zorlaştı, SpO₂ düşüyor. Wheezing duyuluyor.',
    cues: ['SpO₂ düşüyor', 'Tepe basınç yüksek', 'Wheezing / kapnografi eğimli'], dev: { hr: 0.25, sys: 0.1, spo2: -10 },
    steps: [
      { vague: 'Oksijenlen (FiO₂)', actions: ['o2_100'],
        ventCheck: (v) => Number(v.fio2) >= 80,
        ventHint: 'Ventilatörden FiO₂ ≥ %80 yapabilirsin.',
        hint: '%100 O₂ ile başla (hızlı komut veya ventilatör FiO₂ ≥ %80).', ok: 'Oksijen desteği artırıldı.' },
      { vague: 'Derinleştir veya ekspirasyonu uzat', actions: ['derinlik_artir', 'volatil_artir', 'ekspirasyon_uzat'],
        drugs: [d('Propofol', 'mg/kg', 0.3, 1.5), d('Ketamin', 'mg/kg', 0.2, 1.5), d('Sevofluran', '%', 1.8, 4.0)],
        ventCheck: (v) => Number(v.ie) >= 3,
        ventHint: 'Ventilatörde İ:E oranını 1:3 veya üzerine çıkarabilirsin.',
        hint: 'Yüzeyel anestezi refleksi tetikler: derinliği artır (propofol / ketamin / sevofluran) veya ventilatörde İ:E ≥ 1:3 yap.', ok: 'Havayolu direnci gevşiyor.' },
      { vague: 'Bronkodilatör ver',
        drugs: [
          d('Salbutamol', 'mg', 1, 5.5), d('Adrenalin', 'mcg/kg', 0.05, 1.5),
          d('Ketamin', 'mg/kg', 0.2, 1.5), d('Magnezyum Sülfat', 'mg/kg', 15, 60),
          d('Deksametazon', 'mg', 4, 10), d('Hidrokortizon', 'mg', 50, 250),
        ],
        hint: 'Salbutamol birinci seçenek; dirençte adrenalin, ketamin, magnezyum sülfat veya steroid (deksametazon/hidrokortizon) eklenebilir.', ok: 'Bronkodilatasyon başladı.' }],
    bad: ['Neostigmin', 'Esmolol', 'Metoprolol', 'Morfin'] },
  { id: 'hypercapnia', phase: 'maintenance', title: 'EtCO₂ yükselmesi', needsAirway: true,
    story: 'EtCO₂ yavaş yavaş yükseliyor. Hasta hipoventile ediliyor olabilir.',
    cues: ['EtCO₂ yüksek', 'Nabız ve tansiyon hafif arttı'], dev: { hr: 0.18, sys: 0.12, etco2: 20 },
    steps: [
      { vague: 'Ventilasyonu düzelt', actions: ['ventilasyon_artir'],
        ventCheck: (v, b) => Number(v.rate) >= (Number(b?.rate) || 12) + 3 || Number(v.vt) >= (Number(b?.vt) || 450) + 80 || Number(v.rate) >= 18,
        ventHint: 'Ventilatörde RR’yi ≥ +3 artır veya VT’yi ≥ +80 mL yükselt.',
        hint: 'Dakika ventilasyonunu artır (hızlı komut veya doğrudan ventilatör RR/VT ayarı).', ok: 'Ventilasyon artırıldı.' },
      { vague: 'Cihazı kontrol et', actions: ['devre_kontrol', 'tup_pozisyon'], hint: 'Devre, soda lime ve tüp pozisyonunu kontrol et.', ok: 'Cihaz kontrol edildi.' }],
    bad: ['Fentanil', 'Morfin', 'Midazolam'] },
  { id: 'laryngospasm', phase: 'emergence', title: 'Laringospazm', needsAirway: true,
    story: 'Uyanma sırasında inspiratuvar stridor, SpO₂ hızla düşüyor. Göğüs hareket ediyor ama hava girmiyor.',
    cues: ['SpO₂ hızla düşüyor', 'Nabız arttı', 'Stridor / hava akımı yok'], dev: { hr: 0.35, sys: 0.1, spo2: -15, etco2: -20 },
    steps: [
      { vague: 'Oksijen ve havayolu', actions: ['o2_100', 'cpap'],
        ventCheck: (v) => Number(v.fio2) >= 90,
        ventHint: 'Ventilatörden FiO₂ ≥ %90 yapabilirsin.',
        hint: '%100 O₂, çene itme ve pozitif basınç (CPAP) ilk adım.', ok: 'Pozitif basınç uygulanıyor.' },
      { vague: 'Spazmı çöz',
        drugs: [d('Propofol', 'mg/kg', 0.3, 1.5), d('Süksinilkolin', 'mg/kg', 0.1, 0.8), d('Lidokain', 'mg/kg', 0.5, 1.8), d('Sevofluran', '%', 2, 5)],
        hint: 'Küçük doz propofol, düşük doz süksinilkolin, IV lidokain veya derinleştirme (sevofluran) spazmı çözebilir.', ok: 'Spazm çözüldü.' }],
    bad: ['Neostigmin', 'Fentanil', 'Midazolam'] },
  { id: 'residual', phase: 'emergence', title: 'Rezidüel nöromüsküler blok', needsAirway: true,
    story: 'Hasta uyandı ama solunumu yüzeyel ve zayıf, başını kaldıramıyor.',
    cues: ['Zayıf solunum', 'SpO₂ hafif düşük', 'Baş kaldırma yok'], dev: { hr: 0.25, sys: 0.08, spo2: -6 },
    steps: [
      { vague: 'Bloğu değerlendir', actions: ['tof_kontrol'], hint: 'TOF izlemi ile blok derinliğini göster.', ok: 'TOF düşük, blok devam ediyor.' },
      { vague: 'Bloğu geri çevir', drugs: [d('Sugammadeks', 'mg/kg', 2, 4.5), d('Neostigmin', 'mg/kg', 0.03, 0.07)], hint: 'Sugammadeks (rokuronyuma özgü) ya da neostigmin (+ atropin/glikopirolat).', ok: 'Blok geri dönüyor.' }],
    bad: ['Rokuronyum (Esmeron)', 'Fentanil', 'Midazolam'] },
  { id: 'emergence_htn', phase: 'emergence', title: 'Uyanmada hipertansiyon / taşikardi', needsAirway: false,
    story: 'Uyanma sırasında öksürük, ajitasyon ve ağrı. Tansiyon ve nabız hızla yükseliyor.',
    cues: ['Tansiyon yüksek', 'Nabız yüksek', 'Öksürük / huzursuzluk'], dev: { hr: 0.4, sys: 0.3, dia: 0.25 },
    steps: [
      { vague: 'Nedeni değerlendir', actions: ['agri_kontrol', 'hasta_sakinlestir', 'derinlik_artir'], hint: 'Ağrı, tüp rahatsızlığı ve ajitasyonu değerlendir; hastayı sakinleştir.', ok: 'Neden değerlendirildi.' },
      { vague: 'Hemodinamiyi kontrol et',
        drugs: [
          d('Esmolol', 'mg/kg', 0.3, 1.5), d('Labetalol', 'mg/kg', 0.07, 0.4), d('Metoprolol', 'mg/kg', 0.015, 0.1),
          d('Nitrogliserin', 'mcg/kg', 0.5, 2.5), d('Nitrogliserin', 'mcg/kg/dk', 0.3, 5), d('Nitroprussid', 'mcg/kg/dk', 0.2, 5),
          d('Fentanil', 'mcg/kg', 0.3, 2.0), d('Remifentanil', 'mcg/kg', 0.2, 1.0), d('Lidokain', 'mg/kg', 0.5, 1.8),
          d('Deksmedetomidin', 'mcg/kg', 0.2, 0.8), d('Propofol', 'mg/kg', 0.2, 1.0), d('Magnezyum Sülfat', 'mg/kg', 15, 60),
        ],
        hint: 'Birçok uygun seçenek var: esmolol, labetalol, metoprolol, nitrogliserin, nitroprussid, fentanil, remifentanil, lidokain, deksmedetomidin, propofol veya magnezyum.', ok: 'Hemodinami toparlanıyor.' }],
    bad: ['Efedrin', 'Fenilefrin', 'Adrenalin', 'Noradrenalin'] },
  { id: 'shivering', phase: 'emergence', title: 'Titreme ve hipotermi', needsAirway: false,
    story: 'Uyanma sırasında hastada şiddetli titreme var, vücut ısısı düşük. Oksijen tüketimi artıyor.',
    cues: ['Vücut ısısı düşük', 'Nabız arttı', 'SpO₂ hafif düşük'], dev: { hr: 0.2, sys: 0.1, spo2: -3, temp: -1.4 },
    steps: [
      { vague: 'Isıt', actions: ['isitma'], hint: 'Üfleme battaniyesi ve ısıtılmış sıvı başla.', ok: 'Isıtma başladı.' },
      { vague: 'Titremeyi kes',
        drugs: [
          d('Petidin', 'mg/kg', 0.15, 0.5), d('Deksmedetomidin', 'mcg/kg', 0.2, 0.8),
          d('Tramadol', 'mg/kg', 0.3, 1.8), d('Magnezyum Sülfat', 'mg/kg', 15, 55),
          d('Ketamin', 'mg/kg', 0.15, 0.6), d('Ondansetron', 'mg/kg', 0.05, 0.2),
        ],
        hint: 'Petidin, deksmedetomidin, tramadol, magnezyum sülfat, düşük doz ketamin veya ondansetron titremeyi azaltır.', ok: 'Titreme azalıyor.' }],
    bad: ['Rokuronyum (Esmeron)', 'Atropin', 'Propofol'] }
];

const HIGH = ['bradycardia', 'desaturation', 'bleeding', 'bronchospasm', 'laryngospasm'];
EVENTS.forEach((x) => { x.priority = HIGH.includes(x.id) ? 'high' : 'medium'; });

/* ---------- Seçim ve tekrar önleme ---------- */
const KEY = 'anestezi-idame-olaylar';
const recent = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
export const rememberEvent = (id) => { try { localStorage.setItem(KEY, JSON.stringify([...recent().filter((x) => x !== id), id].slice(-6))); } catch { /* yoksay */ } };

/** Vaka başına olay sayısı: %25 olaysız, %45 tek, %30 iki (en fazla 2). */
export function planEvents() {
  const r = Math.random();
  if (r < 0.25) return { maint: false, emerg: false };
  if (r < 0.7) return Math.random() < 0.6 ? { maint: true, emerg: false } : { maint: false, emerg: true };
  return { maint: true, emerg: true };
}
export function pickEvent(phase, { hasAirway, used = [] }) {
  const pool = EVENTS.filter((e) => e.phase === phase && (!e.needsAirway || hasAirway) && !used.includes(e.id));
  if (!pool.length) return null;
  const rec = recent();
  const fresh = pool.filter((e) => !rec.includes(e.id));
  const list = fresh.length ? fresh : pool;
  return list[Math.floor(Math.random() * list.length)];
}

/* ---------- Olay penceresi ---------- */
const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
const TIMEOUT = 150;

export function EventModal({ event, patient, baseVitals, limits, rr, etco2Active, drugOptions, soundEnabled, analgesia = 0, ventSettings = null, onApplyDrug, onOpenVentilatorSettings, onFinish }) {
  const w = patient.weight;
  const [done, setDone] = useState([]);
  const [penalty, setPenalty] = useState(0);
  const [bumps, setBumps] = useState(0);
  const [log, setLog] = useState([{ t: 'info', x: 'Monitörde değişiklik fark ettin. İlaç, ventilatör veya hızlı komutlarla müdahale et.' }]);
  const [seconds, setSeconds] = useState(0);
  const [expert, setExpert] = useState(0);
  const [hint, setHint] = useState('');
  const [state, setState] = useState('running');
  const [form, setForm] = useState({ drug: '', dose: '', unit: 'mg' });
  const [filter, setFilter] = useState('');
  const finishedRef = useRef(false);
  const finishTimerRef = useRef(null);
  const ventBaseRef = useRef(ventSettings ? { ...ventSettings } : null);
  useEffect(() => { if (soundEnabled) sting(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (finishTimerRef.current) clearTimeout(finishTimerRef.current); }, []);

  // Ventilatör ayar değişikliklerini olay adımlarıyla otomatik eşleştir
  useEffect(() => {
    if (!ventSettings || state !== 'running') return;
    if (!ventBaseRef.current) { ventBaseRef.current = { ...ventSettings }; return; }
    const base = ventBaseRef.current;
    if (JSON.stringify(ventSettings) === JSON.stringify(base)) return;
    event.steps.forEach((step, idx) => {
      if (done.includes(idx) || typeof step.ventCheck !== 'function') return;
      if (step.ventCheck(ventSettings, base)) {
        setDone((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
        say('ok', `✓ Ventilatör ayarı uygulandı — ${step.ok}`);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ventSettings, state, event]);

  const actionIds = useMemo(() => {
    const correct = event.steps.flatMap((s) => s.actions || []);
    const extra = ['volatil_azalt', 'derinlik_artir', 'sivi_hizli', 'o2_100', 'cerraha_haber', 'agri_kontrol', 'aspirasyon'].filter((a) => !correct.includes(a));
    return shuffle([...new Set([...correct, ...shuffle(extra).slice(0, 3), ...shuffle(WRONG).slice(0, 3)])]);
  }, [event]);

  const finish = (success, extraSeconds) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setState(success ? 'ok' : 'timeout');
    if (soundEnabled) (success ? chime : buzz)();
    finishTimerRef.current = setTimeout(() => onFinish({ id: event.id, title: event.title, phase: event.phase, success, penalty, expert: expert > 0, seconds: extraSeconds ?? seconds }), success ? 2200 : 2600);
  };

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { if (seconds >= TIMEOUT && state === 'running') finish(false, TIMEOUT); }, [seconds]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (state === 'running' && done.length === event.steps.length) finish(true); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const say = (t, x) => setLog((p) => [{ t, x }, ...p].slice(0, 7));
  const bad = (cost, msg) => { setPenalty((p) => Math.min(0.7, p + cost)); setBumps((b) => b + 1); say('bad', msg); };

  const doAction = (id) => {
    if (state !== 'running') return;
    if (soundEnabled) tickClick();
    const idx = event.steps.findIndex((s) => (s.actions || []).includes(id));
    if (idx >= 0) {
      if (done.includes(idx)) { say('info', `“${ACTIONS[id]}” zaten yapıldı.`); return; }
      setDone((p) => [...p, idx]); say('ok', `✓ ${ACTIONS[id]} — ${event.steps[idx].ok}`);
    } else {
      setPenalty((p) => Math.min(0.7, p + 0.05)); say('bad', `“${ACTIONS[id]}” bu olayda yardımcı olmaz (hafif puan kaybı).`);
    }
  };

  const applyDrug = () => {
    if (state !== 'running') return;
    if (soundEnabled) applyClick();
    const dose = parseLocalizedNumber(form.dose);
    if (!form.drug || !Number.isFinite(dose) || dose <= 0) { say('info', 'İlaç ve pozitif sayısal doz girmelisin.'); return; }
    const idx = event.steps.findIndex((s, i) => !done.includes(i) && (s.drugs || []).some((x) => x.n === form.drug));
    if (idx < 0) {
      if (event.steps.some((s, i) => done.includes(i) && (s.drugs || []).some((x) => x.n === form.drug))) { say('info', `${form.drug} için etki zaten sağlandı.`); return; }
      onApplyDrug?.(form.drug, dose, form.unit, { bad: event.bad.includes(form.drug), overdose: false });
      if (event.bad.includes(form.drug)) bad(0.15, `${form.drug} bu olayda durumu kötüleştirir! Monitör geriledi.`);
      else { setPenalty((p) => Math.min(0.7, p + 0.05)); say('bad', `${form.drug} bu olayın tedavisinde yer almaz (hafif puan kaybı).`); }
      return;
    }
    const win = event.steps[idx].drugs.find((x) => x.n === form.drug);
    // Aynı ilaç için birden fazla birim/rota varsa (örn. bolus vs infüzyon), uyumlu ilk birimi bul
    const matchingWins = event.steps[idx].drugs.filter((x) => x.n === form.drug);
    let chosenWin = win;
    let v = null;
    for (const candidate of matchingWins) {
      const test = convert(dose, form.unit, candidate.unit, w);
      if (test !== null) { chosenWin = candidate; v = test; break; }
    }
    if (v === null) { say('info', `Birim uygun değil. Bu ilaç için ${matchingWins.map((x) => x.unit).join(' veya ')} cinsinden hesapla (kilo: ${w} kg).`); return; }
    const isCriticalOverdose = v > chosenWin.hi * 2;
    onApplyDrug?.(form.drug, dose, form.unit, { bad: false, overdose: isCriticalOverdose });
    if (v < chosenWin.lo) { say('info', `${form.drug} dozu düşük kaldı (${v.toFixed(2)} ${chosenWin.unit}), etki yetersiz. Hedef ≈ ${chosenWin.lo}–${chosenWin.hi} ${chosenWin.unit}.`); return; }
    if (v > chosenWin.hi * 4) { setBumps((b) => b + 5); bad(0.4, `${form.drug} KRİTİK aşırı doz (${v.toFixed(1)} ${chosenWin.unit})! Hasta kötüleşti, hemodinami çöküyor.`); return; }
    if (v > chosenWin.hi * 2) { bad(0.25, `${form.drug} dozu tehlikeli derecede yüksek (${v.toFixed(2)} ${chosenWin.unit})! Hemodinami kötüleşti.`); return; }
    if (v > chosenWin.hi) setPenalty((p) => Math.min(0.7, p + 0.1));
    setDone((p) => [...p, idx]);
    say('ok', `✓ ${form.drug} ${v > chosenWin.hi ? '(doz yüksek, puan kırıldı) ' : ''}— ${event.steps[idx].ok}`);
    setForm({ drug: '', dose: '', unit: form.unit });
  };

  const askExpert = () => {
    if (state !== 'running') return;
    const next = event.steps.findIndex((_, i) => !done.includes(i));
    if (next < 0) return;
    setExpert((e) => e + 1);
    setHint(`Uzman: ${event.steps[next].hint}`);
  };

  const progress = done.length / event.steps.length;
  const resid = state === 'ok' ? 0 : (1 - progress) * (1 + 0.15 * bumps);
  const dv = event.dev;
  const stimulusResponse = ['tachycardia', 'hypertension', 'emergence_htn'].includes(event.id) ? Math.max(0.35, 1 - analgesia * 0.55) : 1;
  const shown = {
    hr: Math.max(25, baseVitals.hr * (1 + (dv.hr || 0) * resid * stimulusResponse)),
    systolic: Math.max(40, baseVitals.systolic * (1 + (dv.sys || 0) * resid * stimulusResponse)),
    diastolic: Math.max(20, baseVitals.diastolic * (1 + (dv.dia ?? dv.sys ?? 0) * resid * stimulusResponse)),
    spo2: Math.min(100, Math.max(50, baseVitals.spo2 + (dv.spo2 || 0) * resid)),
    etco2: Math.max(8, baseVitals.etco2 + (dv.etco2 || 0) * resid),
    temp: baseVitals.temp + (dv.temp || 0) * resid
  };

  const q = filter.trim().toLocaleLowerCase('tr-TR');
  const shownActions = actionIds.filter((a) => !q || ACTIONS[a].toLocaleLowerCase('tr-TR').includes(q));
  const drugList = drugOptions.filter((x) => x !== 'Diğer' && (!q || x.toLocaleLowerCase('tr-TR').includes(q) || x === form.drug));
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0'), ss = String(seconds % 60).padStart(2, '0');

  return (
    <div className="ev-overlay" role="dialog" aria-modal="true">
      <div className={`ev-panel ${state}`}>
        <header className="ev-head">
          <div className="ev-title"><AlertTriangle size={20} className="ev-siren" /><div><small>VAKA SIRASINDA OLAY</small><h3>{event.title}</h3></div></div>
          <div className="ev-head-right">
            <span className="ev-timer"><Clock size={14} />{mm}:{ss}<i style={{ width: `${Math.min(100, (seconds / TIMEOUT) * 100)}%` }} /></span>
            <button type="button" className="ev-expert" onClick={askExpert} disabled={state !== 'running'}><Lightbulb size={14} />Uzman görüşü <b>−15%</b></button>
          </div>
        </header>

        <IdameMonitor vitals={shown} rr={rr} limits={limits} sensors={{ ecg: true, spo2: true, nibp: true }} lockSensors onOpenVentilatorSettings={onOpenVentilatorSettings} soundEnabled={soundEnabled} setSoundEnabled={() => {}} etco2Active={etco2Active} stepLabel="Olay" title={patient.title} forceAlarm={state === 'running' ? { label: event.title, priority: event.priority } : null} />

        <div className="ev-body">
          <section className="ev-card ev-story"><h4><Stethoscope size={15} />Ne oluyor?</h4><p>{event.story}</p><div className="ev-cues">{event.cues.map((c) => <span key={c}>{c}</span>)}</div>
            {hint && <p className="ev-hint"><Lightbulb size={14} />{hint}</p>}
            <ol className="ev-steps">{event.steps.map((s, i) => <li key={i} className={done.includes(i) ? 'is-done' : ''}>{done.includes(i) ? <CheckCircle2 size={15} /> : <span>{i + 1}</span>}{s.vague}{s.drugs && s.drugs.length > 1 ? <small style={{ marginLeft: 6, opacity: 0.65, fontSize: 10 }}>({new Set(s.drugs.map((x) => x.n)).size} alternatif)</small> : null}</li>)}</ol>
          </section>

          <section className="ev-card">
            <h4><Search size={15} />Hızlı ara</h4>
            <input className="ev-input" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="İlaç veya işlem ara… (örn. efedrin, oksijen, TOF)" />
            <h4 style={{ marginTop: 10 }}><Syringe size={15} />İlaç uygula <small>({w} kg)</small></h4>
            <div className="ev-drug">
              <select className="ev-input" value={form.drug} onChange={(e) => setForm({ ...form, drug: e.target.value })}><option value="">İlaç seç…</option>{drugList.map((x) => <option key={x}>{x}</option>)}</select>
              <input className="ev-input" type="text" inputMode="decimal" value={form.dose} onChange={(e) => setForm({ ...form, dose: e.target.value })} placeholder="Doz" />
              <select className="ev-input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>{['mg', 'mcg', 'mg/kg', 'mcg/kg', 'mcg/kg/dk', 'mg/kg/dk', 'mcg/kg/sa', 'mL', 'mL/kg', '%', 'g', 'mEq', 'U'].map((u) => <option key={u}>{u}</option>)}</select>
              <button type="button" className="ev-apply" onClick={applyDrug} disabled={state !== 'running'}>Uygula</button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
              <h4 style={{ margin: 0 }}><Zap size={15} />Hızlı komutlar</h4>
              {onOpenVentilatorSettings && (
                <button type="button" className="ev-vent-btn" onClick={onOpenVentilatorSettings} disabled={state !== 'running'} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 8, background: 'rgba(14,165,233,0.18)', border: '1px solid rgba(56,189,248,0.45)', color: '#bae6fd', cursor: 'pointer' }}>
                  <Wind size={13} />Ventilatörü aç
                </button>
              )}
            </div>
            <div className="ev-actions">{shownActions.map((a) => <button type="button" key={a} onClick={() => doAction(a)} disabled={state !== 'running'}>{ACTIONS[a]}</button>)}{!shownActions.length && <em>Eşleşen komut yok.</em>}</div>
          </section>
        </div>

        <ul className="ev-log">{log.map((l, i) => <li key={i} className={l.t}>{l.x}</li>)}</ul>

        {state !== 'running' && (
          <div className={`ev-result ${state}`}>
            <div className="ev-result-box">
              {state === 'ok' ? <><CheckCircle2 size={44} /><h3>Başarılı!</h3><p>{event.title} yönetildi. Hasta stabil, vakaya devam.</p></> : <><AlertTriangle size={44} /><h3>Süre doldu</h3><p>Olay yeterince yönetilemedi; ekibin yardımıyla stabilize edildi.</p></>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
