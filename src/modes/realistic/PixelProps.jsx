// Gerçekçi Mod'a özel 16-bit Pixel-Art Tıbbi Cihaz SVG ikonları

export function PixelVitalMonitorIcon({ alarm = false, hrOn = false, spo2On = false }) {
  return (
    <svg viewBox="0 0 140 112" shapeRendering="crispEdges" className="rm-pixel-svg w-32 h-auto">
      {/* Monitör dış kasa */}
      <rect x="12" y="10" width="116" height="86" fill="#334155" />
      <rect x="16" y="14" width="108" height="78" fill="#1e293b" />
      {/* Alarm üst LED */}
      <rect x="60" y="6" width="20" height="6" fill={alarm ? '#f43f5e' : '#10b981'} />
      {/* CRT/LCD Ekran */}
      <rect x="22" y="20" width="76" height="58" fill="#020617" />
      {/* EKG yeşil dalga */}
      <rect x="26" y="34" width="14" height="2" fill={hrOn ? '#4ade80' : '#334155'} />
      <rect x="40" y="24" width="4" height="12" fill={hrOn ? '#4ade80' : '#334155'} />
      <rect x="44" y="34" width="16" height="2" fill={hrOn ? '#4ade80' : '#334155'} />
      <rect x="60" y="26" width="4" height="10" fill={hrOn ? '#4ade80' : '#334155'} />
      <rect x="64" y="34" width="28" height="2" fill={hrOn ? '#4ade80' : '#334155'} />
      {/* SpO2 mavi dalga */}
      <rect x="26" y="54" width="18" height="2" fill={spo2On ? '#22d3ee' : '#334155'} />
      <rect x="44" y="46" width="8" height="8" fill={spo2On ? '#22d3ee' : '#334155'} />
      <rect x="52" y="54" width="40" height="2" fill={spo2On ? '#22d3ee' : '#334155'} />
      {/* EtCO2 sarı dalga */}
      <rect x="26" y="70" width="20" height="2" fill="#facc15" />
      <rect x="46" y="64" width="22" height="6" fill="#facc15" />
      <rect x="68" y="70" width="24" height="2" fill="#facc15" />
      {/* Sağ düğme sütunu */}
      <rect x="104" y="22" width="14" height="10" fill="#0ea5e9" />
      <rect x="104" y="36" width="14" height="10" fill="#475569" />
      <rect x="104" y="50" width="14" height="10" fill="#475569" />
      <rect x="104" y="64" width="14" height="14" fill="#f59e0b" />
      {/* Ayak */}
      <rect x="48" y="96" width="44" height="8" fill="#475569" />
    </svg>
  );
}

export function PixelAirwayCartIcon({ active = false }) {
  return (
    <svg viewBox="0 0 120 72" shapeRendering="crispEdges" className="rm-pixel-svg w-24 h-auto">
      <rect x="8" y="8" width="104" height="56" fill="#1e293b" />
      <rect x="12" y="12" width="96" height="48" fill="#0f172a" />
      {/* Pixel Laringoskop */}
      <rect x="20" y="20" width="8" height="26" fill="#cbd5e1" />
      <rect x="28" y="20" width="20" height="6" fill="#94a3b8" />
      <rect x="46" y="22" width="4" height="4" fill="#fde047" />
      {/* Pixel ETT Tüp */}
      <rect x="60" y="18" width="6" height="26" fill={active ? '#38bdf8' : '#64748b'} />
      <rect x="66" y="38" width="14" height="6" fill={active ? '#38bdf8' : '#64748b'} />
      {/* Pixel Yüz Maskesi */}
      <rect x="86" y="22" width="16" height="22" fill="#38bdf8" fillOpacity="0.45" />
      <rect x="90" y="26" width="8" height="14" fill="#bae6fd" />
    </svg>
  );
}

export function PixelDrugCartIcon({ ivOpen = false, infCount = 0 }) {
  return (
    <svg viewBox="0 0 120 76" shapeRendering="crispEdges" className="rm-pixel-svg w-24 h-auto">
      {/* İlaç arabası gövdesi */}
      <rect x="14" y="18" width="92" height="48" fill="#334155" />
      <rect x="18" y="22" width="84" height="16" fill="#1e293b" />
      <rect x="18" y="42" width="84" height="20" fill="#0f172a" />
      {/* İnfüzyon pompası ekranı */}
      <rect x="22" y="24" width="32" height="12" fill="#020617" />
      <rect x="25" y="28" width="18" height="4" fill={infCount > 0 ? '#22d3ee' : '#475569'} />
      {/* Şırıngalar & İlaç şişeleri */}
      <rect x="62" y="24" width="10" height="12" fill="#10b981" />
      <rect x="76" y="24" width="10" height="12" fill="#f59e0b" />
      <rect x="90" y="24" width="8" height="12" fill="#f43f5e" />
      {/* Üst serum şişesi */}
      <rect x="28" y="4" width="14" height="14" fill={ivOpen ? '#38bdf8' : '#64748b'} />
      <rect x="32" y="8" width="6" height="6" fill="#e0f2fe" />
      {/* Tekerlekler */}
      <rect x="22" y="66" width="10" height="6" fill="#64748b" />
      <rect x="88" y="66" width="10" height="6" fill="#64748b" />
    </svg>
  );
}

export function PixelRecordBookIcon() {
  return (
    <svg viewBox="0 0 120 68" shapeRendering="crispEdges" className="rm-pixel-svg w-24 h-auto">
      {/* Klipsli dosya */}
      <rect x="24" y="10" width="56" height="52" fill="#78350f" />
      <rect x="42" y="6" width="20" height="8" fill="#cbd5e1" />
      <rect x="30" y="16" width="44" height="40" fill="#fef3c7" />
      {/* Kayıt satırları */}
      <rect x="34" y="22" width="34" height="3" fill="#0f172a" />
      <rect x="34" y="29" width="28" height="3" fill="#0284c7" />
      <rect x="34" y="36" width="32" height="3" fill="#0f172a" />
      <rect x="34" y="43" width="24" height="3" fill="#dc2626" />
      {/* Kalem */}
      <rect x="86" y="18" width="6" height="34" fill="#f59e0b" />
      <rect x="86" y="52" width="6" height="6" fill="#0f172a" />
    </svg>
  );
}

export function PixelSuctionUnitIcon({ active = false }) {
  return (
    <svg viewBox="0 0 120 68" shapeRendering="crispEdges" className="rm-pixel-svg w-24 h-auto">
      <rect x="24" y="12" width="72" height="48" fill="#1e293b" />
      {/* Vakum kavanozu */}
      <rect x="32" y="18" width="24" height="36" fill="#0f172a" />
      <rect x="36" y="36" width="16" height="14" fill={active ? '#38bdf8' : '#0284c7'} />
      {/* Basınç göstergesi */}
      <rect x="64" y="18" width="22" height="22" fill="#f8fafc" />
      <rect x="73" y="24" width="4" height="10" fill="#ef4444" />
      <rect x="64" y="44" width="22" height="10" fill={active ? '#22c55e' : '#475569'} />
    </svg>
  );
}
