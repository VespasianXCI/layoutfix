import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Book, 
  ClipboardList, 
  Settings, 
  Search, 
  ChevronRight, 
  Calendar, 
  Droplets, 
  Trash2, 
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Activity, 
  BarChart3, 
  Zap, 
  Layout, 
  Waves, 
  CircleDot, 
  Hexagon, 
  Flame, 
  Pencil, 
  Map, 
  Navigation, 
  Star, 
  Trophy, 
  Moon, 
  Sun, 
  TrendingUp, 
  Sprout, 
  ChevronDown, 
  LineChart, 
  Globe,
  Box,
  Filter,
  Syringe,
  FlaskConical,
  MapPin,
  LogOut,
  Cloud,
  CloudRain,
  CloudLightning,
  Snowflake,
  CloudFog,
  CloudSun
} from 'lucide-react';
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  addDoc, 
  onSnapshot, 
  deleteDoc, 
  updateDoc,
  query,
  QuerySnapshot,
  DocumentData,
  FirestoreError,
  Firestore,
  QueryDocumentSnapshot
} from 'firebase/firestore';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  User,
  Auth
} from 'firebase/auth';

// --- Interfaces für TypeScript ---
interface BeeLocation {
  id?: string;
  name: string;
  lat?: string;
  lng?: string;
  image?: string;
}

interface Hive {
  id?: string;
  number: string;
  name?: string;
  queenYear: number;
  breed: string;
  locationId: string;
  bodyType: string;
  type: 'Wirtschaftsvolk' | 'Ableger';
  currentRating?: number;
}

interface BeeLog {
  id?: string;
  hiveId?: string;
  date: string;
  type: 'Durchsicht' | 'Behandlung' | 'Ernte';
  notes?: string;
  strength?: string;
  combSit?: string;
  temper?: string;
  foodAmount?: string;
  agent?: string;
  amount?: string;
  honeyType?: string;
  selectedHives?: string[];
  locationId?: string;
}

interface ConfirmAction {
  title: string;
  message: string;
  type: 'danger' | 'warning';
  onConfirm?: () => void;
}

// --- Eigene Icons (SVG) ---
const HoneyJarIcon = ({ size = 24, className = "" }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M8 3h8c1 0 2 .5 2 1.5S17 6 16 6H8C7 6 6 5.5 6 4.5S7 3 8 3z" />
    <path d="M6 6c-1 0-2 1-2 2v10c0 2 2 3 8 3s8-1 8-3V8c0-1-1-2-2-2" />
    <path d="M4 11h16" />
    <path d="M12 11v5" opacity="0.3" />
    <path d="M8 11v4" opacity="0.2" />
    <path d="M16 11v4" opacity="0.2" />
  </svg>
);

const BeehiveIcon = ({ size = 24, className = "" }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 3c4.5 0 8 2 8 6v10c0 1-1 2-2 2H6c-1 0-2-1-2-2V9c0-4 3.5-6 8-6z" />
    <path d="M4 9h16" />
    <path d="M4 13h16" />
    <path d="M4 17h16" />
    <path d="M10 17v2a2 2 0 0 0 4 0v-2" />
  </svg>
);

const BeeIcon = ({ size = 24, className = "" }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" opacity="0.1" fill="currentColor" />
    <path d="M7 12h10" />
    <path d="M7 8h10" />
    <path d="M7 16h10" />
    <path d="M12 2v20" strokeOpacity="0.2" />
    <path d="M17.5 7.5c1.5-1.5 3.5-1.5 5 0s1.5 3.5 0 5c-1.5 1.5-3.5 1.5-5 0" />
    <path d="M6.5 7.5c-1.5-1.5-3.5-1.5-5 0s-1.5 3.5 0 5c1.5 1.5 3.5 1.5 5 0" />
  </svg>
);

// --- Firebase Konfiguration ---
// HINWEIS: Ersetze diese Platzhalter durch deine echten Daten aus der Firebase-Konsole.
const firebaseConfig = {
  apiKey: "AIzaSyCsjC1NNf6jFF4g9ia2HfxsFw0qNsiwAu0",
  authDomain: "imkerlog-689fb.firebaseapp.com",
  projectId: "imkerlog-689fb",
  storageBucket: "imkerlog-689fb.firebasestorage.app",
  messagingSenderId: "191262926641",
  appId: "1:191262926641:web:a853dd067e3f8dd699f210",
  measurementId: "G-Y268NMNSV5"
};

const app: FirebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth: Auth = getAuth(app);
const db: Firestore = getFirestore(app);
const appId = (typeof (window as any).__app_id !== 'undefined') ? (window as any).__app_id : 'imkerlog-app-v1';

// --- Konstanten ---
const RATING_OPTIONS = ["Gering bis fehlend", "mäßig", "befriedigend", "gut"];
const AGENT_OPTIONS = ["Ameisensäure", "Oxalsäure", "Milchsäure", "Thymol", "Varromed", "ApilifeVar", "Apistan", "Sonstiges"];
const scoreMap: Record<string, number> = { "Gering bis fehlend": 1, "mäßig": 2, "befriedigend": 3, "gut": 4 };

const getQueenColor = (year: number | undefined) => {
  const colors = [
    { name: 'Blau', hex: '#2563eb', contrast: 'text-white' },
    { name: 'Weiß', hex: '#f8fafc', contrast: 'text-slate-900' },
    { name: 'Gelb', hex: '#fbbf24', contrast: 'text-slate-950' },
    { name: 'Rot', hex: '#ef4444', contrast: 'text-white' },
    { name: 'Grün', hex: '#22c55e', contrast: 'text-slate-950' }
  ];
  const digit = year ? parseInt(year.toString().slice(-1)) : NaN;
  return isNaN(digit) ? { hex: '#cbd5e1', contrast: 'text-slate-800' } : colors[digit % 5];
};

// --- Wetter Widget ---
const WeatherWidget = ({ lat, lng }: { lat?: string; lng?: string }) => {
  const [weather, setWeather] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!lat || !lng) {
      setLoading(false);
      return;
    }
    const fetchWeather = async () => {
      try {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true`);
        const data = await res.json();
        if (data.current_weather) setWeather(data.current_weather);
      } catch (err) {
        console.error("Wetterfehler:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchWeather();
  }, [lat, lng]);

  if (loading) return <div className="text-[10px] text-slate-400 font-bold animate-pulse px-2">Wetter lädt...</div>;
  if (!weather) return null;

  const getWeatherDetails = (code: number) => {
    if (code === 0) return { icon: Sun, color: "text-amber-500", desc: "Klar" };
    if (code <= 3) return { icon: CloudSun, color: "text-slate-400", desc: "Wolkig" };
    if (code <= 48) return { icon: CloudFog, color: "text-slate-400", desc: "Nebel" };
    if (code <= 67) return { icon: CloudRain, color: "text-blue-400", desc: "Regen" };
    if (code <= 77) return { icon: Snowflake, color: "text-blue-200", desc: "Schnee" };
    if (code <= 99) return { icon: CloudLightning, color: "text-purple-500", desc: "Gewitter" };
    return { icon: Cloud, color: "text-slate-400", desc: "Unbekannt" };
  };

  const { icon: WIcon, color, desc } = getWeatherDetails(weather.weathercode);

  return (
    <div className="flex items-center space-x-1.5 bg-white/60 dark:bg-slate-800/60 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 backdrop-blur-sm shadow-sm" title={desc}>
      <WIcon size={14} className={color} />
      <span className="text-[10px] font-black text-slate-700 dark:text-slate-200">{Math.round(weather.temperature)}°C</span>
    </div>
  );
};

// --- Hauptkomponente ---
const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [hives, setHives] = useState<Hive[]>([]);
  const [locations, setLocations] = useState<BeeLocation[]>([]);
  const [logs, setLogs] = useState<BeeLog[]>([]);
  const [view, setView] = useState('dashboard');
  const [selectedHiveId, setSelectedHiveId] = useState<string | null>(null);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [editingHiveId, setEditingHiveId] = useState<string | null>(null);
  const [editingLocationId, setEditingLocationId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [harvestYearFilter, setHarvestYearFilter] = useState(new Date().getFullYear().toString());
  const [harvestLocationFilter, setHarvestLocationFilter] = useState('Alle');

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const initAuth = async () => {
      try {
        const token = (window as any).__initial_auth_token;
        if (token) {
          await signInWithCustomToken(auth, token);
        }
      } catch (e) {
        console.error("Auth Fehler:", e);
      } finally {
        setAuthLoading(false);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u: User | null) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !db) return;
    
    const hivesRef = collection(db, 'artifacts', appId, 'users', user.uid, 'hives');
    const locationsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'locations');
    const logsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'logs');

    const unsubHives = onSnapshot(query(hivesRef), (s: QuerySnapshot<DocumentData>) => setHives(s.docs.map((d: QueryDocumentSnapshot<DocumentData>) => ({ id: d.id, ...d.data() } as Hive))), (e: FirestoreError) => console.error(e));
    const unsubLocs = onSnapshot(query(locationsRef), (s: QuerySnapshot<DocumentData>) => setLocations(s.docs.map((d: QueryDocumentSnapshot<DocumentData>) => ({ id: d.id, ...d.data() } as BeeLocation))), (e: FirestoreError) => console.error(e));
    const unsubLogs = onSnapshot(query(logsRef), (s: QuerySnapshot<DocumentData>) => setLogs(s.docs.map((d: QueryDocumentSnapshot<DocumentData>) => ({ id: d.id, ...d.data() } as BeeLog))), (e: FirestoreError) => console.error(e));

    return () => { unsubHives(); unsubLocs(); unsubLogs(); };
  }, [user]);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try { await signInWithEmailAndPassword(auth, email, password); } catch (err) { setAuthError('Login fehlgeschlagen.'); }
  };

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try { await createUserWithEmailAndPassword(auth, email, password); } catch (err) { setAuthError('Registrierung fehlgeschlagen.'); }
  };

  const calculateHiveRating = (hiveId: string | undefined): string => {
    if (!hiveId) return "0";
    const hiveLogs = logs.filter(l => l.hiveId === hiveId && l.type === 'Durchsicht');
    if (hiveLogs.length === 0) return "0";
    const latest = [...hiveLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    
    const fields: (keyof BeeLog)[] = ['strength', 'combSit', 'temper', 'foodAmount'];
    let total = 0, count = 0;
    fields.forEach(f => { 
      const val = latest[f] as string;
      if (val && scoreMap[val]) { total += scoreMap[val]; count++; } 
    });
    return count > 0 ? (total / count).toFixed(1) : "0";
  };

  const selectedHive = useMemo(() => hives.find(h => h.id === (selectedHiveId || editingHiveId)), [hives, selectedHiveId, editingHiveId]);
  const hiveLocation = useMemo(() => locations.find(l => l.id === selectedHive?.locationId), [locations, selectedHive]);
  
  const selectedLogs = useMemo(() => 
    logs.filter(l => l.hiveId === selectedHiveId && l.type !== 'Ernte').sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [logs, selectedHiveId]
  );

  const harvests = useMemo(() => 
    logs.filter(l => l.type === 'Ernte').sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [logs]
  );

  const sortedLocations = useMemo(() => {
    return [...locations].sort((a, b) => (a.name || "").localeCompare(b.name || "", undefined, { sensitivity: 'base' }));
  }, [locations]);

  const groupedHives = useMemo(() => {
    const filtered = hives.filter(h => {
      const loc = locations.find(l => l.id === h.locationId);
      return (
        h.number?.toLowerCase().includes(searchTerm.toLowerCase()) || 
        h.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        loc?.name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    });

    const groups: Record<string, { production: Hive[], nucs: Hive[], locCoords: BeeLocation }> = {};
    filtered.forEach(hive => {
      const loc = locations.find(l => l.id === hive.locationId);
      const locName = loc?.name || 'Kein Standort';
      if (!groups[locName]) groups[locName] = { production: [], nucs: [], locCoords: loc || { name: 'Unbekannt' } };
      const hiveData = { ...hive, currentRating: Number(calculateHiveRating(hive.id)) };
      if (hive.type === 'Ableger') groups[locName].nucs.push(hiveData); else groups[locName].production.push(hiveData);
    });
    return groups;
  }, [hives, locations, logs, searchTerm]);

  const statsValues = useMemo(() => {
    const totalHoney = harvests.reduce((sum, l) => sum + (parseFloat(l.amount || "0") || 0), 0);
    const rankedHives = hives.map(h => ({ ...h, rating: calculateHiveRating(h.id) })).sort((a, b) => Number(b.rating) - Number(a.rating));
    return { totalHoney: totalHoney.toFixed(1), rankedHives };
  }, [harvests, hives, logs]);

  const harvestStatsValues = useMemo(() => {
    const years = new Set([new Date().getFullYear().toString()]);
    harvests.forEach(h => { if (h.date) years.add(h.date.substring(0, 4)); });
    const availableYears = Array.from(years).sort().reverse();

    let filteredHarvests = harvests.filter(h => {
      const yearMatch = harvestYearFilter === 'Alle' || (h.date && h.date.startsWith(harvestYearFilter));
      const locMatch = harvestLocationFilter === 'Alle' || h.locationId === harvestLocationFilter;
      return yearMatch && locMatch;
    });

    const totalHoney = filteredHarvests.reduce((sum, h) => sum + (parseFloat(h.amount || "0") || 0), 0);
    const honeyByType: Record<string, number> = {};
    filteredHarvests.forEach(h => {
      const type = h.honeyType || 'Sonstiger';
      honeyByType[type] = (honeyByType[type] || 0) + (parseFloat(h.amount || "0") || 0);
    });

    const uniqueHarvestedHives = new Set();
    filteredHarvests.forEach(h => {
      if (h.selectedHives && Array.isArray(h.selectedHives)) {
        h.selectedHives.forEach(id => uniqueHarvestedHives.add(id));
      } else if (h.hiveId) {
        uniqueHarvestedHives.add(h.hiveId);
      }
    });

    return { totalHoney: totalHoney.toFixed(1), hiveCount: uniqueHarvestedHives.size, honeyByType, availableYears };
  }, [harvests, hives, harvestYearFilter, harvestLocationFilter]);

  const saveHive = async (data: Hive) => {
    if (!db || !user) return;
    const coll = collection(db, 'artifacts', appId, 'users', user.uid, 'hives');
    if (editingHiveId) {
      await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'hives', editingHiveId), { ...data } as any);
      setEditingHiveId(null); setView('detail');
    } else {
      await addDoc(coll, { ...data } as any);
      setView('dashboard');
    }
  };

  const saveLocation = async (data: BeeLocation) => {
    if (!db || !user) return;
    const coll = collection(db, 'artifacts', appId, 'users', user.uid, 'locations');
    if (editingLocationId) {
      await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'locations', editingLocationId), { ...data } as any);
      setEditingLocationId(null);
    } else {
      await addDoc(coll, { ...data } as any);
    }
    setView('manageLocations');
  };

  const saveLog = async (data: BeeLog) => {
    if (!db || !user || !selectedHiveId) return;
    const coll = collection(db, 'artifacts', appId, 'users', user.uid, 'logs');
    if (editingLogId) {
      await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'logs', editingLogId), { ...data } as any);
    } else {
      await addDoc(coll, { ...data, hiveId: selectedHiveId } as any);
    }
    setEditingLogId(null); setView('detail');
  };

  const saveHarvest = async (data: Partial<BeeLog>) => {
    if (!db || !user) return;
    await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'logs'), { ...data, type: 'Ernte' } as any);
  };

  const dissolveHive = async () => {
    if (!db || !user || !selectedHiveId) return;
    const targetId = selectedHiveId;
    setSelectedHiveId(null); setView('dashboard');
    await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'hives', targetId));
    const relatedLogs = logs.filter(l => l.hiveId === targetId);
    await Promise.all(relatedLogs.map(l => deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'logs', l.id!))));
  };

  const openInMaps = (lat?: string, lng?: string) => { if (lat && lng) window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank'); };

  const pollenPattern = `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23f59e0b' fill-opacity='0.08' fill-rule='evenodd'%3E%3Ccircle cx='10' cy='10' r='1.5'/%3E%3Ccircle cx='40' cy='30' r='2'/%3E%3Ccircle cx='25' cy='50' r='1'/%3E%3C/g%3E%3C/svg%3E")`;
  const ambientGlow = 'radial-gradient(circle at 10% 0%, rgba(245, 158, 11, 0.12) 0%, transparent 45%)';

  if (authLoading) return <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-900"><div className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div></div>;
  if (!user) return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col justify-center transition-colors duration-500" style={{ backgroundImage: pollenPattern, backgroundAttachment: 'fixed' }}>
        <div className="flex flex-col items-center justify-center p-6 space-y-8">
          <div className="w-24 h-24 bg-gradient-to-br from-amber-400 to-amber-600 rounded-3xl flex items-center justify-center shadow-lg text-white"><BeeIcon size={48} /></div>
          <div className="text-center"><h1 className="text-3xl font-black text-slate-800 dark:text-white mb-2 tracking-tight">ImkerLog</h1><p className="text-slate-500 dark:text-slate-400 font-medium">Melde dich an, um deine Völker zu verwalten.</p></div>
          <div className="w-full max-w-sm bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl p-8 rounded-[40px] shadow-2xl border border-white/50 dark:border-slate-700/50">
            {authError && <div className="bg-red-50 text-red-600 p-3 rounded-xl text-xs font-bold mb-4 text-center">{authError}</div>}
            <form className="space-y-4" onSubmit={authMode === 'login' ? handleEmailLogin : (e: React.FormEvent) => { e.preventDefault(); setAuthError(''); createUserWithEmailAndPassword(auth, email, password).catch(() => setAuthError('Registrierung fehlgeschlagen.')); }}>
              <input type="email" required placeholder="E-Mail" className="w-full bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl font-medium outline-none focus:ring-2 focus:ring-amber-500 shadow-sm" value={email} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)} />
              <input type="password" required placeholder="Passwort" className="w-full bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl font-medium outline-none focus:ring-2 focus:ring-amber-500 shadow-sm" value={password} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)} />
              <button type="submit" className="w-full bg-amber-500 text-white font-bold py-4 rounded-2xl shadow-lg hover:bg-amber-600 transition-all active:scale-95">{authMode === 'login' ? 'Anmelden' : 'Registrieren'}</button>
            </form>
            <div className="mt-6 flex flex-col space-y-4 text-center">
              <button onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} className="text-xs font-bold text-slate-500 hover:text-amber-600">{authMode === 'login' ? 'Neu hier? Konto erstellen' : 'Bereits registriert? Hier anmelden'}</button>
              <div className="flex items-center"><div className="flex-grow h-px bg-slate-200"></div><span className="px-3 text-[10px] font-black text-slate-300">ODER</span><div className="flex-grow h-px bg-slate-200"></div></div>
              <button onClick={() => { setAuthError(''); signInAnonymously(auth).catch(() => setAuthError('Gast-Login fehlgeschlagen.')); }} className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold py-3 rounded-2xl active:scale-95">Als Gast testen (Vorschau)</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="max-w-md mx-auto min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white flex flex-col relative shadow-2xl transition-colors duration-500" style={{ backgroundImage: `${pollenPattern}, ${ambientGlow}`, backgroundAttachment: 'fixed' }}>
        {confirmAction && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-900 rounded-[32px] p-8 max-w-sm w-full shadow-2xl border dark:border-slate-800 space-y-6 text-center">
              <div className={`p-4 rounded-full mx-auto w-fit ${confirmAction.type === 'danger' ? 'bg-red-100 text-red-500' : 'bg-amber-100 text-amber-500'}`}><AlertCircle size={40} /></div>
              <div><h3 className="text-xl font-bold">{confirmAction.title}</h3><p className="text-sm text-slate-500">{confirmAction.message}</p></div>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setConfirmAction(null)} className="py-3 px-4 rounded-2xl bg-slate-100 font-bold text-sm">Abbrechen</button>
                <button onClick={() => { confirmAction.onConfirm?.(); setConfirmAction(null); }} className={`py-3 px-4 rounded-2xl font-bold text-sm text-white shadow-lg ${confirmAction.type === 'danger' ? 'bg-red-500' : 'bg-amber-500'}`}>Bestätigen</button>
              </div>
            </div>
          </div>
        )}
        <main className="flex-grow overflow-y-auto pb-20">
          {view === 'dashboard' && (
            <div className="p-4 space-y-6">
              <header className="flex justify-between items-center pt-2">
                <div><h1 className="text-2xl font-black text-amber-900 dark:text-amber-500">ImkerLog</h1><p className="text-amber-700 text-sm font-bold">{hives.length} Völker</p></div>
                <button onClick={() => setView('addHive')} className="bg-amber-500 text-white p-3 rounded-full shadow-lg active:scale-95 transition-all"><Plus size={24} /></button>
              </header>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400" size={18} />
                <input type="text" placeholder="Suchen..." className="w-full bg-white dark:bg-slate-800 border-2 border-amber-100 dark:border-slate-700 rounded-2xl py-3 pl-10 pr-4 text-sm shadow-sm" value={searchTerm} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)} />
              </div>
              <div className="space-y-8 pb-10">
                {Object.entries(groupedHives).sort(([a], [b]) => a.localeCompare(b)).map(([locName, group]) => (
                  <div key={locName} className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center space-x-2">
                        <MapPin size={14} className="text-amber-500" />
                        <h2 className="text-xs font-black text-slate-500 uppercase tracking-widest">{locName}</h2>
                        <WeatherWidget lat={group.locCoords?.lat} lng={group.locCoords?.lng} />
                      </div>
                      {group.locCoords?.lat && group.locCoords?.lng && <button onClick={() => openInMaps(group.locCoords.lat, group.locCoords.lng)} className="text-amber-500 p-1.5 bg-amber-50 dark:bg-slate-800 rounded-lg"><Map size={16} /></button>}
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      {[...group.production, ...group.nucs].map((hive: Hive) => {
                        const qCol = getQueenColor(hive.queenYear);
                        return (
                          <div key={hive.id} onClick={() => { setSelectedHiveId(hive.id!); setView('detail'); }} className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-amber-50 dark:border-slate-700 flex items-center justify-between hover:shadow-md transition-all cursor-pointer">
                            <div className="flex items-center space-x-4">
                              <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black shadow-inner border border-black/10 dark:border-white/10 ${qCol.contrast}`} style={{ backgroundColor: qCol.hex }}>{hive.number}</div>
                              <div>
                                <h3 className="font-bold text-slate-800 dark:text-white flex items-center">{hive.name || `Volk ${hive.number}`}<span className={`ml-2 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter ${hive.type === 'Ableger' ? 'bg-blue-100 text-blue-600' : 'bg-green-100 text-green-600'}`}>{hive.type}</span></h3>
                                <p className="text-[10px] text-slate-500">{hive.breed} • Q-{hive.queenYear}</p>
                              </div>
                            </div>
                            <ChevronRight size={20} className="text-amber-200" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {view === 'detail' && (
            <div className="pb-24">
              <div className="bg-amber-500 p-6 pb-14 text-white relative">
                <button onClick={() => setView('dashboard')} className="absolute left-4 top-6 p-2 bg-white/20 rounded-xl"><ArrowLeft size={20}/></button>
                <button onClick={() => { setEditingHiveId(selectedHiveId); setView('editHive'); }} className="absolute right-4 top-6 p-2 bg-white/20 rounded-xl"><Pencil size={20}/></button>
                <div className="text-center pt-8">
                  <div className={`w-20 h-20 mx-auto rounded-3xl shadow-2xl flex items-center justify-center text-3xl font-black mb-3 border-4 border-white/50 ${getQueenColor(selectedHive?.queenYear).contrast}`} style={{ backgroundColor: getQueenColor(selectedHive?.queenYear).hex }}>{selectedHive?.number}</div>
                  <h2 className="text-2xl font-bold">{selectedHive?.name || `Volk ${selectedHive?.number}`}</h2>
                  <div className="flex flex-col items-center mt-3 space-y-3 text-amber-50">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/30 ${selectedHive?.type === 'Ableger' ? 'bg-blue-600/40' : 'bg-green-600/40'}`}>{selectedHive?.type}</span>
                    <div className="flex items-center space-x-2 bg-white/10 px-4 py-2 rounded-full border border-white/20"><MapPin size={14} className="mr-1.5 opacity-80" /> {hiveLocation?.name || 'Kein Standort'}</div>
                  </div>
                </div>
              </div>
              <div className="p-4 -mt-8 bg-slate-50 dark:bg-slate-900 rounded-t-[40px] min-h-[60vh] space-y-6 shadow-2xl relative z-10">
                <div className="flex justify-between items-center px-2 pt-2"><h3 className="font-bold text-slate-800 dark:text-white flex items-center text-lg"><ClipboardList className="mr-2 text-amber-500" size={22} /> Stockkarte</h3><button onClick={() => { setEditingLogId(null); setView('addLog'); }} className="bg-amber-500 text-white px-5 py-2.5 rounded-2xl text-sm font-bold shadow-md">+ Eintrag</button></div>
                <div className="space-y-4">
                  {selectedLogs.map((log: BeeLog) => (
                    <div key={log.id} className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-sm border-l-8 border-l-amber-400">
                      <div className="flex justify-between items-start mb-2"><span className={`text-[10px] font-black px-2.5 py-1 rounded-lg uppercase ${log.type === 'Behandlung' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'}`}>{log.type}</span><span className="text-[10px] text-slate-500 font-bold">{log.date}</span></div>
                      <p className="text-xs text-slate-700 dark:text-slate-300">{log.notes}</p>
                      <div className="flex justify-end mt-2 space-x-2">
                         <button onClick={() => { setEditingLogId(log.id!); setView('addLog'); }} className="p-1 text-slate-400 hover:text-amber-500"><Pencil size={14} /></button>
                         <button onClick={() => setConfirmAction({ title: 'Löschen?', message: 'Eintrag wirklich löschen?', type: 'danger', onConfirm: () => deleteDoc(doc(db, 'artifacts', appId, 'users', user!.uid, 'logs', log.id!)) })} className="p-1 text-slate-400 hover:text-red-500"><Trash2 size={14}/></button>
                      </div>
                    </div>
                  ))}
                </div>
                <button onClick={() => setConfirmAction({ title: 'Volk auflösen?', message: 'Wirklich unwiderruflich auflösen?', type: 'danger', onConfirm: dissolveHive })} className="w-full flex items-center justify-center text-red-400 py-8 text-[10px] font-black uppercase tracking-[0.3em]"><Trash2 size={16} className="mr-2" /> Volk auflösen</button>
              </div>
            </div>
          )}
          {view === 'addHive' || view === 'editHive' ? (
            <div className="p-4 space-y-6">
              <div className="flex items-center space-x-2"><button onClick={() => setView(editingHiveId ? 'detail' : 'dashboard')} className="p-2 text-slate-500"><ArrowLeft/></button><h2 className="text-xl font-bold">{editingHiveId ? 'Volk bearbeiten' : 'Neues Volk'}</h2></div>
              <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl space-y-5 shadow-sm">
                <input type="text" placeholder="Volksnummer" className="w-full bg-slate-50 dark:bg-slate-900 p-3 rounded-xl font-bold" value={selectedHive?.number || ''} onChange={(e: React.ChangeEvent<HTMLInputElement>) => editingHiveId && setHives(hives.map((h: Hive) => h.id === editingHiveId ? {...h, number: e.target.value} : h))} />
                <select className="w-full bg-slate-50 dark:bg-slate-900 p-3 rounded-xl font-bold" value={selectedHive?.locationId || ''} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => editingHiveId && setHives(hives.map((h: Hive) => h.id === editingHiveId ? {...h, locationId: e.target.value} : h))}>
                  <option value="">Standort wählen...</option>
                  {sortedLocations.map((l: BeeLocation) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
                <button disabled={!selectedHive?.number} onClick={() => selectedHive && saveHive(selectedHive)} className="w-full py-4 rounded-2xl bg-amber-500 text-white font-bold shadow-lg disabled:opacity-50">Speichern</button>
              </div>
            </div>
          ) : null}
          {view === 'addLog' && <AddLogComp editingLogId={editingLogId} logs={logs} onSave={saveLog} onCancel={() => setView('detail')} />}
          {view === 'harvests' && <HarvestViewComp stats={statsValues} harvests={harvests} locations={sortedLocations} onSave={saveHarvest} setConfirmAction={setConfirmAction} user={user} db={db} appId={appId} />}
          {view === 'stats' && <StatsViewComp rankedHives={statsValues.rankedHives} harvestStats={harvestStatsValues} harvestYearFilter={harvestYearFilter} setHarvestYearFilter={setHarvestYearFilter} harvestLocationFilter={harvestLocationFilter} setHarvestLocationFilter={setHarvestLocationFilter} locations={sortedLocations} />}
          {view === 'settings' && <SettingsView user={user} darkMode={darkMode} setDarkMode={setDarkMode} setView={setView} />}
          {view === 'manageLocations' && <ManageLocationsComp locations={sortedLocations} hives={hives} setView={setView} setEditingLocationId={setEditingLocationId} setConfirmAction={setConfirmAction} user={user} db={db} appId={appId} />}
          {view === 'addLocation' && <LocationFormComp onSave={saveLocation} onCancel={() => setView('manageLocations')} />}
          {view === 'editLocation' && <LocationFormComp editingLocationId={editingLocationId} locations={locations} onSave={saveLocation} onCancel={() => setView('manageLocations')} />}
        </main>
        <nav className="fixed bottom-0 w-full max-md:max-w-full md:max-w-md bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border-t dark:border-slate-700 h-20 flex items-center justify-around z-50 rounded-t-3xl shadow-lg">
          <button onClick={() => setView('dashboard')} className={`flex flex-col items-center ${view === 'dashboard' ? 'text-amber-500' : 'text-slate-300'}`}><BeehiveIcon size={24}/><span className="text-[8px] font-black uppercase mt-1">Völker</span></button>
          <button onClick={() => setView('harvests')} className={`flex flex-col items-center ${view === 'harvests' ? 'text-amber-500' : 'text-slate-300'}`}><HoneyJarIcon size={24}/><span className="text-[8px] font-black uppercase mt-1">Ernte</span></button>
          <button onClick={() => setView('stats')} className={`flex flex-col items-center ${view === 'stats' ? 'text-amber-500' : 'text-slate-300'}`}><BarChart3 size={24}/><span className="text-[8px] font-black uppercase mt-1">Statistik</span></button>
          <button onClick={() => setView('settings')} className={`flex flex-col items-center ${view === 'settings' ? 'text-amber-500' : 'text-slate-300'}`}><Settings size={24}/><span className="text-[8px] font-black uppercase mt-1">Setup</span></button>
        </nav>
      </div>
    </div>
  );
};

// --- Hilfskomponenten ---

const AddLogComp = ({ editingLogId, logs, onSave, onCancel }: any) => {
  const isEditing = !!editingLogId;
  const [form, setForm] = useState<BeeLog>(isEditing ? { ...logs.find((l: any) => l.id === editingLogId)! } : { date: new Date().toISOString().split('T')[0], type: 'Durchsicht', strength: 'befriedigend', combSit: 'befriedigend', temper: 'gut', foodAmount: 'befriedigend', notes: '' });
  return (
    <div className="p-4 space-y-6 pb-24">
      <div className="flex items-center space-x-2"><button onClick={onCancel} className="p-2 text-slate-500"><ArrowLeft/></button><h2 className="text-xl font-bold">{isEditing ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}</h2></div>
      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl space-y-5 shadow-sm border dark:border-slate-700">
        <div className="flex gap-2 p-1.5 bg-slate-50 dark:bg-slate-900 rounded-2xl">
          {['Durchsicht', 'Behandlung'].map(t => (<button key={t} type="button" onClick={() => setForm({...form, type: t as any})} className={`flex-1 py-2 text-[10px] font-black rounded-xl transition-all ${form.type === t ? 'bg-white dark:bg-slate-800 shadow-sm text-amber-600' : 'text-slate-400'}`}>{t}</button>))}
        </div>
        <input type="date" className="w-full bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl font-bold outline-none dark:[color-scheme:dark]" value={form.date} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({...form, date: e.target.value})} />
        {form.type === 'Durchsicht' && <div className="space-y-4 pt-2">
            <label className="block text-[10px] font-black text-slate-500 uppercase px-1">Volksstärke</label>
            <div className="flex flex-wrap gap-1.5">
              {RATING_OPTIONS.map(opt => <button key={opt} type="button" onClick={() => setForm({...form, strength: opt})} className={`flex-1 min-w-[70px] py-2 text-[9px] font-bold rounded-xl border ${form.strength === opt ? 'bg-amber-500 text-white' : 'bg-slate-50 dark:bg-slate-900'}`}>{opt}</button>)}
            </div>
        </div>}
        {form.type === 'Behandlung' && <div><label className="block text-[10px] font-black text-slate-500 uppercase px-1">Mittel</label><select className="w-full bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl font-bold" value={form.agent} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm({...form, agent: e.target.value})}>{AGENT_OPTIONS.map(o => <option key={o}>{o}</option>)}</select></div>}
        <textarea placeholder="Notizen..." className="w-full bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl min-h-[120px] outline-none" value={form.notes} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm({...form, notes: e.target.value})} />
        <button onClick={() => onSave(form)} className="w-full py-4 bg-amber-500 text-white font-bold rounded-2xl shadow-lg">Speichern</button>
      </div>
    </div>
  );
};

const HarvestViewComp = ({ stats, harvests, locations, onSave, setConfirmAction, user, db, appId }: any) => {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<any>({ date: new Date().toISOString().split('T')[0], locationId: '', selectedHives: [], amount: '', honeyType: 'Frühtracht' });
  return (
    <div className="p-4 space-y-6 pb-24">
      <header className="flex justify-between items-center"><div><h1 className="text-2xl font-bold text-amber-900 dark:text-amber-500">Ernte</h1><p className="text-amber-700 text-sm">Gesamt: {stats.totalHoney} kg</p></div><button onClick={() => setShowAdd(!showAdd)} className="bg-amber-500 text-white p-3 rounded-full shadow-lg"><Plus size={24} /></button></header>
      {showAdd && (
        <div className="bg-amber-50 dark:bg-slate-800 p-6 rounded-[32px] space-y-4 border-2 border-amber-200">
          <select className="w-full bg-white dark:bg-slate-900 rounded-xl p-3 font-bold" value={form.locationId} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm({...form, locationId: e.target.value, selectedHives: []})}>
            <option value="">Standort wählen...</option>{locations.map((l: any) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <input type="number" step="0.1" className="w-full bg-white dark:bg-slate-900 rounded-xl p-3 font-bold" placeholder="Menge in kg" value={form.amount} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({...form, amount: e.target.value})} />
          <div className="flex gap-2"><button onClick={() => setShowAdd(false)} className="flex-1 py-3 bg-slate-200 rounded-xl font-bold text-sm">Abbrechen</button><button onClick={() => { onSave(form); setShowAdd(false); }} className="flex-1 py-3 bg-amber-500 text-white rounded-xl font-bold text-sm">Speichern</button></div>
        </div>
      )}
      <div className="space-y-4">
        {harvests.map((h: any) => (
          <div key={h.id} className="bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-sm flex items-center justify-between border-l-8 border-l-amber-500">
            <div className="flex items-center space-x-4"><HoneyJarIcon size={20} className="text-amber-600" /><div><h3 className="font-black text-sm">{h.amount} kg</h3><p className="text-[10px] font-bold text-slate-400 uppercase">{h.date}</p></div></div>
            <button onClick={() => setConfirmAction({ title: 'Löschen?', message: 'Ernte entfernen?', type: 'danger', onConfirm: () => deleteDoc(doc(db, 'artifacts', appId, 'users', user!.uid, 'logs', h.id!)) })} className="text-slate-300 hover:text-red-500"><Trash2 size={18}/></button>
          </div>
        ))}
      </div>
    </div>
  );
};

const LocationFormComp = ({ editingLocationId, locations, onSave, onCancel }: any) => {
  const isEditing = !!editingLocationId;
  const [form, setForm] = useState<BeeLocation>(isEditing ? { ...locations!.find((l: any) => l.id === editingLocationId)! } : { name: '', lat: '', lng: '', image: '' });
  return (
    <div className="p-4 space-y-6">
      <div className="flex items-center space-x-2"><button onClick={onCancel} className="p-2 text-slate-500"><ArrowLeft/></button><h2 className="text-xl font-bold">{isEditing ? 'Standort ändern' : 'Neuer Standort'}</h2></div>
      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl space-y-5 shadow-sm">
        <input type="text" placeholder="Name" className="w-full bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl font-bold outline-none" value={form.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({...form, name: e.target.value})} />
        <div className="grid grid-cols-2 gap-3">
          <input type="text" placeholder="Breitengrad" className="w-full bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl" value={form.lat} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({...form, lat: e.target.value})} />
          <input type="text" placeholder="Längengrad" className="w-full bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl" value={form.lng} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({...form, lng: e.target.value})} />
        </div>
        <button disabled={!form.name} onClick={() => onSave(form)} className="w-full py-4 bg-amber-500 text-white font-bold rounded-2xl shadow-lg active:scale-95 disabled:opacity-50">Speichern</button>
      </div>
    </div>
  );
};

const ManageLocationsComp = ({ locations, hives, setView, setEditingLocationId, setConfirmAction, user, db, appId }: any) => (
  <div className="p-4 space-y-6 pb-24">
    <div className="flex items-center justify-between"><button onClick={() => setView('settings')} className="p-2 text-slate-500"><ArrowLeft size={24}/></button><button onClick={() => setView('addLocation')} className="bg-amber-500 text-white p-2 rounded-xl"><Plus size={20}/></button></div>
    <div className="space-y-3">
      {locations.map((loc: BeeLocation) => (
        <div key={loc.id} className="bg-white dark:bg-slate-800 p-4 rounded-2xl flex items-center justify-between shadow-sm border dark:border-slate-700">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-amber-500 overflow-hidden">{loc.image ? <img src={loc.image} className="w-full h-full object-cover" /> : <BeehiveIcon size={24} />}</div>
            <div><h3 className="font-bold text-sm">{loc.name}</h3><p className="text-[10px] text-slate-400">{loc.lat || '-'}, {loc.lng || '-'}</p></div>
          </div>
          <div className="flex space-x-2">
             <button onClick={() => { setEditingLocationId(loc.id!); setView('editLocation'); }} className="p-2 text-slate-300 hover:text-amber-500"><Pencil size={18}/></button>
             <button onClick={() => {
                if (hives.some((h: Hive) => h.locationId === loc.id)) { setConfirmAction({ title: 'Nicht möglich', message: 'Diesem Standort sind noch Völker zugewiesen.', type: 'warning' }); return; }
                setConfirmAction({ title: 'Löschen?', message: `Standort "${loc.name}" wirklich löschen?`, type: 'danger', onConfirm: () => deleteDoc(doc(db, 'artifacts', appId, 'users', user!.uid, 'locations', loc.id!)) });
             }} className="p-2 text-slate-300 hover:text-red-500"><Trash2 size={18}/></button>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const StatsViewComp = ({ rankedHives, harvestStats, harvestYearFilter, setHarvestYearFilter, harvestLocationFilter, setHarvestLocationFilter, locations }: any) => (
  <div className="p-4 space-y-6 pb-24">
    <h2 className="text-2xl font-bold">Statistik</h2>
    <div className="bg-white dark:bg-slate-800 p-6 rounded-[32px] shadow-sm border dark:border-slate-700">
      <h3 className="text-xs font-black text-slate-500 uppercase mb-4 tracking-widest">Beste Völker</h3>
      <div className="space-y-3">{rankedHives.slice(0, 5).map((h: any, i: number) => (<div key={h.id} className="flex justify-between text-sm font-bold"><span>{i+1}. {h.number}</span><span className="text-amber-500 flex items-center"><Star size={12} fill="currentColor" className="mr-1"/> {h.rating}</span></div>))}</div>
    </div>
    <div className="space-y-4 pt-4 border-t dark:border-slate-800">
      <div className="flex gap-2">
        <select className="flex-1 bg-white dark:bg-slate-800 rounded-xl p-3 text-xs font-bold outline-none" value={harvestYearFilter} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setHarvestYearFilter(e.target.value)}><option value="Alle">Alle Jahre</option>{harvestStats.availableYears.map((y: any) => <option key={y} value={y}>{y}</option>)}</select>
        <select className="flex-1 bg-white dark:bg-slate-800 rounded-xl p-3 text-xs font-bold outline-none" value={harvestLocationFilter} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setHarvestLocationFilter(e.target.value)}><option value="Alle">Alle Stände</option>{locations.map((l: any) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
      </div>
      <div className="bg-gradient-to-br from-amber-400 to-amber-600 p-8 rounded-[40px] text-white shadow-lg relative overflow-hidden">
        <Droplets className="absolute -right-8 -top-8 opacity-20" size={160} /><p className="text-amber-100 text-[10px] font-black uppercase mb-1">Ernte Auswahl</p><p className="text-7xl font-black">{harvestStats.totalHoney} <span className="text-3xl font-medium">kg</span></p>
        <div className="flex justify-between mt-8 pt-8 border-t border-white/20"><div><p className="text-[10px] opacity-70 uppercase font-bold mb-1">Völker</p><p className="text-3xl font-black">{harvestStats.hiveCount}</p></div><div className="text-right"><p className="text-[10px] opacity-70 uppercase font-bold mb-1">⌀ Schnitt</p><p className="text-3xl font-black">{(Number(harvestStats.totalHoney) / (harvestStats.hiveCount || 1)).toFixed(1)} kg</p></div></div>
      </div>
    </div>
  </div>
);

const SettingsView = ({ user, darkMode, setDarkMode, setView }: any) => (
  <div className="p-4 space-y-6">
    <h2 className="text-2xl font-bold">Setup</h2>
    <div className="bg-white dark:bg-slate-800 p-6 rounded-[32px] shadow-sm border dark:border-slate-700">
      <p className="text-[10px] font-black text-slate-500 uppercase mb-1">Nutzer</p><p className="font-bold text-sm break-all">{user?.isAnonymous ? 'Gast' : user?.email}</p>
    </div>
    <div className="space-y-3">
      <div onClick={() => setView('manageLocations')} className="bg-white dark:bg-slate-800 p-6 rounded-3xl flex justify-between items-center cursor-pointer shadow-sm active:scale-95 transition-all border dark:border-slate-700"><div className="flex items-center space-x-3"><div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-xl text-amber-600"><Globe size={20} /></div><span className="font-bold">Standorte</span></div><ChevronRight size={20} className="text-slate-300" /></div>
      <div onClick={() => setDarkMode(!darkMode)} className="bg-white dark:bg-slate-800 p-6 rounded-3xl flex justify-between items-center cursor-pointer shadow-sm active:scale-95 transition-all border dark:border-slate-700"><div className="flex items-center space-x-3"><div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-xl text-amber-600">{darkMode ? <Moon size={20}/> : <Sun size={20}/>}</div><span className="font-bold">Darkmode</span></div><div className={`w-12 h-6 rounded-full relative transition-colors ${darkMode ? 'bg-amber-500' : 'bg-slate-200 dark:bg-slate-700'}`}><div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${darkMode ? 'right-1' : 'left-1'}`} /></div></div>
    </div>
    <button onClick={() => signOut(auth)} className="w-full bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-6 rounded-3xl font-bold flex justify-between items-center mt-6 shadow-sm border border-red-100 dark:border-red-900/30 active:scale-95">Abmelden <LogOut size={20} /></button>
  </div>
);

export default App;