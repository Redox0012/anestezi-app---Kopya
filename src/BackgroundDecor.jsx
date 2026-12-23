import { Syringe, Pill, HeartPulse, Activity, Stethoscope, Droplets, Wind, Brain, Thermometer, Cross } from 'lucide-react';

const ITEMS = [
  [Syringe, '6%', '14%', 34, 0, 18], [Pill, '88%', '22%', 28, 2, 22], [HeartPulse, '12%', '58%', 38, 4, 20], [Activity, '92%', '64%', 32, 1, 26],
  [Stethoscope, '46%', '8%', 30, 3, 24], [Droplets, '70%', '84%', 26, 5, 19], [Wind, '28%', '88%', 30, 2, 23], [Brain, '78%', '46%', 28, 6, 27],
  [Thermometer, '4%', '86%', 26, 1, 21], [Cross, '56%', '40%', 22, 4, 25]
];

export default function BackgroundDecor() {
  return (
    <div className="bg-decor" aria-hidden="true">
      {ITEMS.map(([Icon, x, y, size, delay, dur], i) => (
        <span key={i} className="bg-decor-item" style={{ left: x, top: y, animationDelay: `-${delay}s`, animationDuration: `${dur}s` }}><Icon size={size} strokeWidth={1.6} /></span>
      ))}
      <i className="bg-decor-orb a" /><i className="bg-decor-orb b" />
    </div>
  );
}
