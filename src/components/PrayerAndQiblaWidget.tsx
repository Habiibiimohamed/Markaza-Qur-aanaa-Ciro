import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Compass,
  MapPin,
  Navigation,
  Sunrise,
  Sunset,
  Moon,
  Sun,
} from 'lucide-react';
import { Language } from '../types';

interface CityPreset {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  tzOffset: number; // hours relative to UTC
}

const CITY_PRESETS: CityPreset[] = [
  { id: 'addis', name: 'Addis Ababa (Finfinnee)', country: 'Ethiopia', lat: 9.0192, lng: 38.7525, tzOffset: 3 },
  { id: 'adama', name: 'Adama', country: 'Ethiopia', lat: 8.54, lng: 39.27, tzOffset: 3 },
  { id: 'diredawa', name: 'Dire Dawa', country: 'Ethiopia', lat: 9.6009, lng: 41.8501, tzOffset: 3 },
  { id: 'harar', name: 'Harar', country: 'Ethiopia', lat: 9.3139, lng: 42.1182, tzOffset: 3 },
  { id: 'jimma', name: 'Jimma', country: 'Ethiopia', lat: 7.6734, lng: 36.8344, tzOffset: 3 },
  { id: 'hawassa', name: 'Hawassa', country: 'Ethiopia', lat: 7.0621, lng: 38.4764, tzOffset: 3 },
  { id: 'nairobi', name: 'Nairobi', country: 'Kenya', lat: -1.2921, lng: 36.8219, tzOffset: 3 },
  { id: 'makkah', name: 'Makkah', country: 'Saudi Arabia', lat: 21.4225, lng: 39.8262, tzOffset: 3 },
  { id: 'madinah', name: 'Madinah', country: 'Saudi Arabia', lat: 24.4672, lng: 39.6111, tzOffset: 3 },
  { id: 'london', name: 'London', country: 'UK', lat: 51.5072, lng: -0.1276, tzOffset: 0 },
];

type CalcMethodId = 'mwl' | 'egypt' | 'makkah' | 'isna' | 'karachi';

const CALC_METHODS: { id: CalcMethodId; label: string; fajrAngle: number; ishaAngle: number; ishaOffsetMin?: number }[] = [
  { id: 'mwl', label: 'Muslim World League (MWL)', fajrAngle: 18, ishaAngle: 17 },
  { id: 'egypt', label: 'Egyptian General Authority', fajrAngle: 19.5, ishaAngle: 17.5 },
  { id: 'makkah', label: 'Umm Al-Qura (Makkah)', fajrAngle: 18.5, ishaAngle: 0, ishaOffsetMin: 90 },
  { id: 'karachi', label: 'Karachi', fajrAngle: 18, ishaAngle: 18 },
  { id: 'isna', label: 'ISNA', fajrAngle: 15, ishaAngle: 15 },
];

const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;

const degToRad = (d: number) => (d * Math.PI) / 180;
const radToDeg = (r: number) => (r * 180) / Math.PI;
const fixHour = (a: number) => ((a % 24) + 24) % 24;
const fixDeg = (a: number) => ((a % 360) + 360) % 360;

function computeQiblaBearing(lat: number, lng: number): { bearing: number; distanceKm: number } {
  const phi1 = degToRad(lat);
  const phi2 = degToRad(KAABA_LAT);
  const dLambda = degToRad(KAABA_LNG - lng);

  const y = Math.sin(dLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(dLambda);
  const bearing = fixDeg(radToDeg(Math.atan2(y, x)));

  // Haversine distance
  const dPhi = phi2 - phi1;
  const a =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = Math.round(6371 * c);

  return { bearing, distanceKm };
}

function julianDay(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { decl: number; eqt: number } {
  const D = jd - 2451545.0;
  const g = fixDeg(357.529 + 0.98560028 * D);
  const q = fixDeg(280.459 + 0.98564736 * D);
  const L = fixDeg(q + 1.915 * Math.sin(degToRad(g)) + 0.02 * Math.sin(degToRad(2 * g)));
  const e = 23.439 - 0.00000036 * D;
  const RA = fixHour(radToDeg(Math.atan2(Math.cos(degToRad(e)) * Math.sin(degToRad(L)), Math.cos(degToRad(L)))) / 15);
  const decl = radToDeg(Math.asin(Math.sin(degToRad(e)) * Math.sin(degToRad(L))));
  let eqt = q / 15 - RA;
  if (eqt > 12) eqt -= 24;
  if (eqt < -12) eqt += 24;
  return { decl, eqt };
}

function computePrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  tzOffset: number,
  methodId: CalcMethodId,
  asrSchool: 'shafi' | 'hanafi'
): { key: string; hours: number; labelOm: string; labelEn: string }[] {
  const method = CALC_METHODS.find((m) => m.id === methodId) || CALC_METHODS[0];
  const jd = julianDay(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  const { decl, eqt } = sunPosition(jd + 0.5);
  const midDay = fixHour(12 - eqt + tzOffset - lng / 15);

  const hourAngle = (angle: number): number => {
    const cosH =
      (-Math.sin(degToRad(angle)) - Math.sin(degToRad(lat)) * Math.sin(degToRad(decl))) /
      (Math.cos(degToRad(lat)) * Math.cos(degToRad(decl)));
    const clamped = Math.max(-1, Math.min(1, cosH));
    return radToDeg(Math.acos(clamped)) / 15;
  };

  const asrFactor = asrSchool === 'hanafi' ? 2 : 1;
  const asrAlt = -radToDeg(Math.atan(1 / (asrFactor + Math.tan(degToRad(Math.abs(lat - decl))))));

  const fajr = midDay - hourAngle(method.fajrAngle);
  const sunrise = midDay - hourAngle(0.833);
  const dhuhr = midDay + 2 / 60; // slight safety margin after zenith
  const asr = midDay + hourAngle(asrAlt);
  const maghrib = midDay + hourAngle(0.833);
  const isha = method.ishaOffsetMin
    ? maghrib + method.ishaOffsetMin / 60
    : midDay + hourAngle(method.ishaAngle);

  return [
    { key: 'fajr', hours: fixHour(fajr), labelOm: 'Subhii (Fajr)', labelEn: 'Fajr' },
    { key: 'sunrise', hours: fixHour(sunrise), labelOm: 'Baha Biiftuu', labelEn: 'Sunrise' },
    { key: 'dhuhr', hours: fixHour(dhuhr), labelOm: 'Zuhrii', labelEn: 'Dhuhr' },
    { key: 'asr', hours: fixHour(asr), labelOm: 'Asrii', labelEn: 'Asr' },
    { key: 'maghrib', hours: fixHour(maghrib), labelOm: 'Magriiba', labelEn: 'Maghrib' },
    { key: 'isha', hours: fixHour(isha), labelOm: 'Ishaa’ii', labelEn: 'Isha' },
  ];
}

function formatHourMin(h: number): string {
  const totalMin = Math.round(fixHour(h) * 60);
  const hh = Math.floor(totalMin / 60) % 24;
  const mm = totalMin % 60;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${suffix}`;
}

function formatCountdown(diffSeconds: number): string {
  const safe = Math.max(0, Math.floor(diffSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function bearingToCardinal(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

export const PrayerAndQiblaWidget: React.FC<{ lang: Language }> = ({ lang }) => {
  const isOm = lang === 'om';
  const [cityId, setCityId] = useState<string>('addis');
  const [customLoc, setCustomLoc] = useState<{ lat: number; lng: number; tzOffset: number; label: string } | null>(null);
  const [methodId, setMethodId] = useState<CalcMethodId>('mwl');
  const [asrSchool, setAsrSchool] = useState<'shafi' | 'hanafi'>('shafi');
  const [locMsg, setLocMsg] = useState('');
  const [now, setNow] = useState<Date>(() => new Date());
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [compassActive, setCompassActive] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeLoc = useMemo(() => {
    if (customLoc) return customLoc;
    const preset = CITY_PRESETS.find((c) => c.id === cityId) || CITY_PRESETS[0];
    return { lat: preset.lat, lng: preset.lng, tzOffset: preset.tzOffset, label: preset.name };
  }, [cityId, customLoc]);

  const prayers = useMemo(
    () => computePrayerTimes(now, activeLoc.lat, activeLoc.lng, activeLoc.tzOffset, methodId, asrSchool),
    [now, activeLoc, methodId, asrSchool]
  );

  const qibla = useMemo(() => computeQiblaBearing(activeLoc.lat, activeLoc.lng), [activeLoc]);

  // Compute current time in target location's timezone for accurate next-prayer countdown
  const { nextPrayer, countdownSec } = useMemo(() => {
    const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
    const localHours = fixHour(utcHours + activeLoc.tzOffset);
    const obligatory = prayers.filter((p) => p.key !== 'sunrise');
    const upcoming = obligatory.find((p) => p.hours > localHours);
    if (upcoming) {
      return { nextPrayer: upcoming, countdownSec: (upcoming.hours - localHours) * 3600 };
    }
    const tomorrowFajr = obligatory[0];
    return { nextPrayer: tomorrowFajr, countdownSec: (24 - localHours + tomorrowFajr.hours) * 3600 };
  }, [now, activeLoc, prayers]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setLocMsg(isOm ? 'Geolocation meeshaa kana irratti hin argamu.' : 'Geolocation is not supported on this device.');
      return;
    }
    setLocMsg(isOm ? 'Bakka keessan barbaadaa jira...' : 'Detecting your location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tzOffset = -new Date().getTimezoneOffset() / 60;
        setCustomLoc({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          tzOffset,
          label: `${pos.coords.latitude.toFixed(2)}°N, ${pos.coords.longitude.toFixed(2)}°E`,
        });
        setLocMsg(isOm ? 'Bakki keessan sirriitti argameera.' : 'Location updated using GPS.');
      },
      () => {
        setLocMsg(isOm ? 'Hayyamni bakkaa hin kennamne. Magaalaa filadhaa.' : 'Location access denied. Select a city from the list.');
      },
      { timeout: 8000 }
    );
  };

  const handleEnableCompass = async () => {
    const handler = (event: DeviceOrientationEvent) => {
      const webkitHeading = (event as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading;
      if (typeof webkitHeading === 'number') {
        setDeviceHeading(webkitHeading);
      } else if (typeof event.alpha === 'number') {
        setDeviceHeading(fixDeg(360 - event.alpha));
      }
    };

    try {
      const DOE = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DOE.requestPermission === 'function') {
        const res = await DOE.requestPermission();
        if (res !== 'granted') {
          setLocMsg(isOm ? 'Hayyamni kompaasii dhorkameera.' : 'Compass permission was denied.');
          return;
        }
      }
      window.addEventListener('deviceorientation', handler, true);
      setCompassActive(true);
      setLocMsg(isOm ? 'Kompaasiin kallattii banameera.' : 'Live device compass active.');
    } catch {
      setLocMsg(isOm ? 'Kompaasiin meeshaa kana irratti hin hojjetu.' : 'Live compass unavailable; use the degree bearing from North.');
    }
  };

  const needleRotation = deviceHeading !== null ? fixDeg(qibla.bearing - deviceHeading) : qibla.bearing;

  const prayerIcon = (key: string) => {
    if (key === 'fajr') return <Moon className="w-4 h-4" />;
    if (key === 'sunrise') return <Sunrise className="w-4 h-4" />;
    if (key === 'dhuhr' || key === 'asr') return <Sun className="w-4 h-4" />;
    if (key === 'maghrib') return <Sunset className="w-4 h-4" />;
    return <Moon className="w-4 h-4" />;
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      {/* Header */}
      <div className="pattern-royal text-white p-5 sm:p-6 border-b border-[#C8A44D]/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#E5C97B] flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>
              {isOm ? 'Yeroo Salaataa & Kallattii Qiblaa' : 'Islamic Prayer Times & Qibla Finder'}
            </span>
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
            {activeLoc.label}
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/85">
            {isOm
              ? `Salaata itti aanu: ${nextPrayer.labelOm} (${formatHourMin(nextPrayer.hours)})`
              : `Next Prayer: ${nextPrayer.labelEn} at ${formatHourMin(nextPrayer.hours)}`}
          </p>
        </div>

        {/* Countdown Pill */}
        <div className="px-5 py-3 rounded-xl bg-white/10 border border-[#C8A44D]/50 text-center shrink-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#E5C97B]">
            {isOm ? `Gara ${nextPrayer.labelOm}tti` : `Time Until ${nextPrayer.labelEn}`}
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-white mt-0.5">
            {formatCountdown(countdownSec)}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="px-5 py-3.5 bg-[#F2F5F9]/80 border-b border-slate-200 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 min-w-[200px] flex-1">
          <MapPin className="w-4 h-4 text-[#0B2545] shrink-0" />
          <select
            aria-label={isOm ? 'Magaalaa filadhu' : 'Select city'}
            value={customLoc ? 'custom' : cityId}
            onChange={(e) => {
              setCustomLoc(null);
              setCityId(e.target.value);
              setLocMsg('');
            }}
            className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B2545]"
          >
            {customLoc && <option value="custom">GPS: {customLoc.label}</option>}
            {CITY_PRESETS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.country}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleUseGps}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-bold hover:bg-[#071A33] cursor-pointer shrink-0"
        >
          <Navigation className="w-3.5 h-3.5 text-[#E5C97B]" />
          <span>{isOm ? 'Bakka Koo Fayyadami' : 'Use My Location'}</span>
        </button>

        <select
          aria-label="Calculation method"
          value={methodId}
          onChange={(e) => setMethodId(e.target.value as CalcMethodId)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
        >
          {CALC_METHODS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>

        <div className="inline-flex p-0.5 bg-white border border-slate-200 rounded-lg">
          {(['shafi', 'hanafi'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setAsrSchool(s)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold capitalize cursor-pointer ${
                asrSchool === s ? 'bg-[#0B2545] text-[#E5C97B]' : 'text-slate-600'
              }`}
            >
              {s === 'shafi' ? "Shafi'i" : 'Hanafi'}
            </button>
          ))}
        </div>
      </div>

      {locMsg && (
        <div className="px-5 py-2 bg-[#F8F2E2] border-b border-[#C8A44D]/30 text-xs text-[#0B2545] font-medium">
          {locMsg}
        </div>
      )}

      {/* Main Split: Prayer Times Grid + Qibla Compass */}
      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Prayer Times List */}
        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {prayers.map((p) => {
              const isNext = p.key === nextPrayer.key;
              return (
                <div
                  key={p.key}
                  className={`p-4 rounded-xl border transition-all space-y-1.5 ${
                    isNext
                      ? 'bg-[#0B2545] border-[#C8A44D] text-white shadow-sm'
                      : 'bg-[#F2F5F9]/70 border-slate-200 text-[#0B2545]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${isNext ? 'text-[#E5C97B]' : 'text-slate-600'}`}>
                      {isOm ? p.labelOm : p.labelEn}
                    </span>
                    <span className={isNext ? 'text-[#E5C97B]' : 'text-[#A68432]'}>
                      {prayerIcon(p.key)}
                    </span>
                  </div>
                  <p className="font-mono text-lg sm:text-xl font-bold tabular-nums">
                    {formatHourMin(p.hours)}
                  </p>
                  {isNext && (
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#E5C97B]">
                      {isOm ? 'Itti aanu' : 'Up next'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            {isOm
              ? 'Yeroo barnootaa fi Hifzii keessaniif qindaa’e. Salaata Subhii booda fi Magriiba booda irra deebiif yeroo gaarii dha.'
              : 'Tailored for center classes and Hifz revision schedules. Local mosque iqamah times may vary by a few minutes.'}
          </p>
        </div>

        {/* Qibla Compass Finder */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-5 rounded-2xl bg-[#FFFCF5] border-2 border-[#C8A44D]/50 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B2545]">
            <Compass className="w-4 h-4 text-[#A68432]" />
            <span>{isOm ? 'Kallattii Qiblaa (Gara Ka’abaa)' : 'Qibla Direction Finder'}</span>
          </div>

          <svg
            viewBox="0 0 200 200"
            className="w-44 h-44 select-none"
            role="img"
            aria-label={`Qibla compass pointing ${Math.round(qibla.bearing)} degrees from North`}
          >
            {/* Outer navy ring */}
            <circle cx="100" cy="100" r="92" fill="#0B2545" stroke="#C8A44D" strokeWidth="4" />
            <circle cx="100" cy="100" r="78" fill="#FFFCF5" stroke="#C8A44D" strokeWidth="1.5" />

            {/* Cardinal ticks */}
            {[0, 90, 180, 270].map((ang) => (
              <line
                key={ang}
                x1="100"
                y1="22"
                x2="100"
                y2="30"
                stroke="#0B2545"
                strokeWidth="2.5"
                transform={`rotate(${ang} 100 100)`}
              />
            ))}
            {[45, 135, 225, 315].map((ang) => (
              <line
                key={ang}
                x1="100"
                y1="24"
                x2="100"
                y2="29"
                stroke="#C8A44D"
                strokeWidth="1.5"
                transform={`rotate(${ang} 100 100)`}
              />
            ))}

            {/* Cardinal labels */}
            <text x="100" y="42" textAnchor="middle" fill="#0B2545" fontSize="12" fontWeight="700">
              N
            </text>
            <text x="159" y="104" textAnchor="middle" fill="#64748B" fontSize="11" fontWeight="700">
              E
            </text>
            <text x="100" y="167" textAnchor="middle" fill="#64748B" fontSize="11" fontWeight="700">
              S
            </text>
            <text x="41" y="104" textAnchor="middle" fill="#64748B" fontSize="11" fontWeight="700">
              W
            </text>

            {/* Qibla Pointer Needle */}
            <g
              transform={`rotate(${needleRotation} 100 100)`}
              style={{ transition: 'transform 0.5s ease-out' }}
            >
              <polygon points="100,32 91,100 100,92 109,100" fill="#C8A44D" stroke="#0B2545" strokeWidth="1.2" />
              <polygon points="100,152 94,100 100,106 106,100" fill="#0B2545" opacity="0.45" />
              {/* Ka'bah emblem at arrow tip */}
              <rect x="94" y="25" width="12" height="12" rx="2" fill="#071A33" stroke="#E5C97B" strokeWidth="1.2" />
            </g>

            {/* Center hub */}
            <circle cx="100" cy="100" r="7" fill="#0B2545" stroke="#C8A44D" strokeWidth="2" />
          </svg>

          <div className="text-center space-y-0.5">
            <p className="font-mono text-lg font-bold text-[#0B2545] tabular-nums">
              {Math.round(qibla.bearing)}° {bearingToCardinal(qibla.bearing)}
            </p>
            <p className="text-[11px] text-slate-600 tabular-nums">
              {qibla.distanceKm.toLocaleString()} km {isOm ? 'gara Ka’abaa (Makkaa)' : 'to the Ka’bah (Makkah)'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleEnableCompass}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
              compassActive
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-white border-slate-300 text-[#0B2545] hover:border-[#0B2545]'
            }`}
          >
            {compassActive
              ? isOm
                ? '✓ Kompaasiin Hojjetaa Jira'
                : '✓ Live Compass Active'
              : isOm
                ? 'Kompaasii Bilbilaa Bani'
                : 'Enable Phone Compass'}
          </button>
        </div>
      </div>
    </div>
  );
};
