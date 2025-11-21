
import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  CheckSquare, 
  FileText, 
  Settings, 
  LogOut, 
  Bot, 
  Menu,
  Shield,
  Plus,
  Save,
  Download,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  List,
  AlertTriangle,
  CheckCircle,
  Key,
  Bell,
  Paperclip,
  File,
  Clock,
  Filter,
  Search,
  Printer,
  Server,
  Database,
  AppWindow,
  ShieldCheck,
  ScanLine,
  Globe,
  Wrench,
  ScrollText,
  Activity,
  Bug,
  MailWarning,
  GraduationCap,
  BookOpen,
  Siren,
  Radar,
  Settings2,
  Building2,
  LineChart,
  Sliders,
  ClipboardCheck,
  BarChart3,
  CheckSquare as CheckSquare2,
  Unlock,
  Presentation,
  Users2,
  Network,
  FileSearch,
  ClipboardList
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as Storage from './services/storageService';
import * as AI from './services/geminiService';
import { Client, ScheduledActivity, ActivityExecution, User, ActivityTemplate, ReportTemplate, EmailConfig, PERMISSIONS, AuditLog, AIConfig, AIProvider } from './types';

// --- Icon Helper ---
const IconMap: Record<string, any> = {
  Server, Database, AppWindow, ShieldCheck, ScanLine, Globe, Wrench, ScrollText, Activity,
  Bug, Shield, MailWarning, GraduationCap, BookOpen, Siren, Radar, Settings2, Key, Save,
  Building2, LineChart, Sliders, ClipboardCheck, BarChart3, FileText, CheckSquare,
  Unlock, Presentation, Users2, Network, CheckSquare2
};

const DynamicIcon = ({ name, className }: { name?: string, className?: string }) => {
  const IconComponent = name && IconMap[name] ? IconMap[name] : Shield;
  return <IconComponent className={className} />;
};

// --- Logic Helpers ---
const generateOccurrences = (schedule: ScheduledActivity, limitDate: Date): Date[] => {
    const dates: Date[] = [];
    const start = new Date(schedule.startDate);
    // Normalize start date to prevent drift
    start.setHours(12,0,0,0);
    
    let current = new Date(start);
    const end = new Date(limitDate);
    end.setHours(23,59,59,999);

    let count = 0;
    while (current <= end && count < 100) {
        dates.push(new Date(current));
        if (schedule.customFrequency === 'Semanal') {
            current.setDate(current.getDate() + 7);
        } else if (schedule.customFrequency === 'Mensual') {
            current.setMonth(current.getMonth() + 1);
        } else if (schedule.customFrequency === 'Trimestral') {
            current.setMonth(current.getMonth() + 3);
        } else if (schedule.customFrequency === 'Semestral') {
            current.setMonth(current.getMonth() + 6);
        } else if (schedule.customFrequency === 'Anual') {
            current.setFullYear(current.getFullYear() + 1);
        } else {
            if (dates.length > 0) break; 
        }
        count++;
    }
    return dates;
};

// Helper to convert UTC/ISO date to local YYYY-MM-DDTHH:mm for input[type="datetime-local"]
const toLocalISOString = (dateStr?: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const offsetMs = date.getTimezoneOffset() * 60000;
    const localDate = new Date(date.getTime() - offsetMs);
    return localDate.toISOString().slice(0, 16);
};

// --- Components ---

const LoginScreen = ({ onLogin }: { onLogin: (u: User) => void }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const user = Storage.verifyCredentials(username, password);
    if (user) {
        onLogin(user);
    } else {
        Storage.logAction(username || 'Desconocido', `Intento fallido de login para usuario: ${username}`, 'error');
        setError("Credenciales inválidas. Intente nuevamente.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 p-8 rounded-2xl border border-slate-800 shadow-2xl shadow-black">
        <div className="text-center mb-8">
          <Shield className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-white">SecOps Nexus</h1>
          <p className="text-slate-400 mt-2">Gestión de Operaciones de Seguridad</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Usuario</label>
            <div className="relative"><Users className="absolute left-3 top-3 w-4 h-4 text-slate-500" /><input type="text" className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 pl-10 text-white focus:ring-2 focus:ring-emerald-500 outline-none" value={username} onChange={e => setUsername(e.target.value)} placeholder="Nombre de usuario" /></div>
          </div>
          <div>
             <label className="block text-sm font-medium text-slate-300 mb-2">Contraseña</label>
             <div className="relative"><Key className="absolute left-3 top-3 w-4 h-4 text-slate-500" /><input type="password" className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 pl-10 text-white focus:ring-2 focus:ring-emerald-500 outline-none" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" /></div>
          </div>
          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
          <button type="submit" className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition-all shadow-lg shadow-emerald-900/20">Iniciar Sesión</button>
        </form>
      </div>
    </div>
  );
};

const Sidebar = ({ activeTab, setActiveTab, isOpen, toggleSidebar, user, onLogout }: any) => {
  const hasPerm = (perm: string) => user.permissions.includes(perm) || user.role === 'Admin';

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard & KPI', icon: LayoutDashboard, show: true },
    { id: 'clients', label: 'Clientes', icon: Users, show: hasPerm(PERMISSIONS.MANAGE_CLIENTS) },
    { id: 'activities', label: 'Gestor de Actividades', icon: List, show: hasPerm(PERMISSIONS.MANAGE_TEMPLATES) },
    { id: 'schedule', label: 'Planificación', icon: Calendar, show: hasPerm(PERMISSIONS.MANAGE_SCHEDULE) },
    { id: 'execution', label: 'Ejecución Tareas', icon: CheckSquare, show: hasPerm(PERMISSIONS.EXECUTE_ACTIVITIES) },
    { id: 'reports', label: 'Reportes e Historial', icon: FileText, show: hasPerm(PERMISSIONS.VIEW_REPORTS) },
    { id: 'audit', label: 'Auditoría', icon: FileSearch, show: hasPerm(PERMISSIONS.VIEW_AUDIT) || user.role === 'Admin' },
    { id: 'ai', label: 'Asistente IA', icon: Bot, show: hasPerm(PERMISSIONS.AI_ACCESS) },
    { id: 'settings', label: 'Configuración', icon: Settings, show: hasPerm(PERMISSIONS.CONFIGURE_SYSTEM) || hasPerm(PERMISSIONS.MANAGE_USERS) },
  ];

  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-black/50 z-20 lg:hidden" onClick={toggleSidebar}></div>}
      <div className={`fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 border-r border-slate-800 transform transition-transform duration-200 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:inset-auto`}>
        <div className="h-16 flex items-center justify-center border-b border-slate-800 bg-slate-950">
          <Shield className="w-8 h-8 text-emerald-500 mr-2" />
          <span className="text-xl font-bold text-white tracking-wider">SECOPS<span className="text-emerald-500">NEXUS</span></span>
        </div>
        <div className="p-4">
          <div className="mb-6 px-2">
             <p className="text-xs text-slate-500 uppercase font-semibold tracking-wider mb-2">Conectado como</p>
             <div className="flex items-center gap-2 text-slate-200">
                <div className="w-8 h-8 rounded-full bg-emerald-900/50 flex items-center justify-center text-emerald-400 font-bold border border-emerald-700">
                  {user.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-medium truncate w-32">{user.name}</p>
                  <p className="text-xs text-slate-400">{user.role}</p>
                </div>
             </div>
          </div>
          <nav className="space-y-1">
            {menuItems.filter(i => i.show).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveTab(item.id); if(window.innerWidth < 1024) toggleSidebar(); }}
                  className={`w-full flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-colors ${
                    activeTab === item.id 
                      ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-600/30' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-4 border-t border-slate-800 bg-slate-950">
          <button onClick={onLogout} className="w-full flex items-center px-3 py-2 text-sm font-medium text-red-400 hover:bg-red-900/20 rounded-lg transition-colors">
            <LogOut className="w-5 h-5 mr-3" />
            Cerrar Sesión
          </button>
        </div>
      </div>
    </>
  );
};

const Dashboard = () => {
  const [clients] = useState(Storage.getClients());
  const [users] = useState(Storage.getUsers());
  const [templates] = useState(Storage.getActivityTemplates());
  const [rawExecutions] = useState(Storage.getExecutions());
  const [notifications, setNotifications] = useState<string[]>([]);
  
  // Filters
  const [startDate, setStartDate] = useState(new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedClient, setSelectedClient] = useState('all');
  const [selectedUser, setSelectedUser] = useState('all');

  useEffect(() => {
    // Daily Notifications Logic
    const checkDailyTasks = () => {
       const todayStr = new Date().toISOString().split('T')[0];
       const schedules = Storage.getSchedules();
       const newNotifs: string[] = [];

       schedules.forEach(sch => {
           const dates = generateOccurrences(sch, new Date());
           const isToday = dates.some(d => d.toISOString().split('T')[0] === todayStr);
           if (isToday) {
               const user = users.find(u => u.id === sch.assignedUserId);
               const tmpl = templates.find(t => t.ID === sch.templateId);
               const client = clients.find(c => c.id === sch.clientId);
               if (user && user.email) {
                   newNotifs.push(`📧 Notificación enviada a ${user.email}: Tarea "${tmpl?.Actividad}" para ${client?.name}`);
               } else if (user) {
                   newNotifs.push(`⚠️ Error: Usuario ${user.name} sin email configurado.`);
               }
           }
       });
       setNotifications(newNotifs);
    };
    checkDailyTasks();
  }, []);

  // Filter Logic
  const filteredExecutions = useMemo(() => {
    return rawExecutions.filter(e => {
       const date = e.executionDate.split('T')[0];
       const matchesDate = date >= startDate && date <= endDate;
       const matchesClient = selectedClient === 'all' || e.clientId === selectedClient;
       const matchesUser = selectedUser === 'all' || e.executedByUserId === selectedUser;
       return matchesDate && matchesClient && matchesUser;
    });
  }, [rawExecutions, startDate, endDate, selectedClient, selectedUser]);

  // KPI Calculations
  const kpiData = useMemo(() => {
    const total = filteredExecutions.length;
    const completed = filteredExecutions.filter(e => e.status === 'Completado').length;
    const pending = filteredExecutions.filter(e => e.status === 'Pendiente' || e.status === 'En Progreso').length;
    const failed = filteredExecutions.filter(e => e.status === 'Fallido').length;
    const totalMinutes = filteredExecutions.reduce((acc, curr) => acc + (curr.durationMinutes || 0), 0);
    const totalHours = (totalMinutes / 60).toFixed(1);
    const avgMinutes = total > 0 ? Math.round(totalMinutes / total) : 0;

    return { total, completed, pending, failed, totalHours, avgMinutes };
  }, [filteredExecutions]);

  // Charts Data
  const statusChartData = [
    { name: 'Completado', value: kpiData.completed, color: '#10b981' },
    { name: 'Pendiente/Prog', value: kpiData.pending, color: '#f59e0b' },
    { name: 'Fallido', value: kpiData.failed, color: '#ef4444' },
  ];

  const analystTimeData = useMemo(() => {
    const data: Record<string, number> = {};
    filteredExecutions.forEach(e => {
        const u = users.find(user => user.id === e.executedByUserId)?.name || 'Desconocido';
        data[u] = (data[u] || 0) + (e.durationMinutes || 0);
    });
    return Object.keys(data).map(k => ({ name: k, horas: parseFloat((data[k] / 60).toFixed(1)) }));
  }, [filteredExecutions]);

  const generateOperationalReport = () => {
     const doc = new jsPDF();
     doc.setFontSize(18);
     doc.text("Reporte Operativo de Seguridad", 14, 20);
     doc.setFontSize(10);
     doc.text(`Período: ${startDate} a ${endDate}`, 14, 28);
     
     autoTable(doc, {
       startY: 35,
       head: [['Métrica', 'Valor']],
       body: [
         ['Total Actividades', kpiData.total],
         ['Horas Consumidas', `${kpiData.totalHours} hrs`],
         ['Tiempo Promedio/Tarea', `${kpiData.avgMinutes} min`],
         ['Tasa de Éxito', `${((kpiData.completed/kpiData.total)*100 || 0).toFixed(0)}%`]
       ],
       theme: 'grid',
       headStyles: { fillColor: [4, 120, 87] }
     });

     // Analyst Table
     const analystRows = analystTimeData.map(d => [d.name, d.horas]);
     doc.text("Desglose por Analista (Horas)", 14, (doc as any).lastAutoTable.finalY + 10);
     autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 15,
        head: [['Analista', 'Horas Registradas']],
        body: analystRows,
        theme: 'striped'
     });

     // Details Table
     const detailRows = filteredExecutions.map(e => {
        const c = clients.find(cl => cl.id === e.clientId)?.name || '-';
        const t = templates.find(tm => tm.ID === e.templateId)?.Actividad || '-';
        const u = users.find(usr => usr.id === e.executedByUserId)?.name || '-';
        return [new Date(e.executionDate).toLocaleDateString(), c, t, u, `${e.durationMinutes || 0} min`];
     });

     doc.text("Detalle de Actividades", 14, (doc as any).lastAutoTable.finalY + 10);
     autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 15,
        head: [['Fecha', 'Cliente', 'Actividad', 'Analista', 'Duración']],
        body: detailRows,
        theme: 'plain',
        styles: { fontSize: 8 }
     });

     doc.save(`Reporte_Operativo_SecOps.pdf`);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header & Filters */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-slate-800 p-4 rounded-xl border border-slate-700">
         <div>
             <h2 className="text-2xl font-bold text-white">Tablero de Control</h2>
             <p className="text-slate-400 text-xs">Monitorización de Servicio y Tiempos</p>
         </div>
         <div className="flex flex-wrap gap-2 items-center">
             <div className="flex items-center bg-slate-900 rounded-lg px-2 border border-slate-600">
                <span className="text-xs text-slate-400 mr-2">Desde:</span>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-transparent border-none text-white text-xs py-2 outline-none" />
             </div>
             <div className="flex items-center bg-slate-900 rounded-lg px-2 border border-slate-600">
                <span className="text-xs text-slate-400 mr-2">Hasta:</span>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-transparent border-none text-white text-xs py-2 outline-none" />
             </div>
             <select value={selectedClient} onChange={e => setSelectedClient(e.target.value)} className="bg-slate-900 border border-slate-600 text-white text-xs rounded-lg px-3 py-2 outline-none">
                 <option value="all">Todos los Clientes</option>
                 {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
             </select>
             <select value={selectedUser} onChange={e => setSelectedUser(e.target.value)} className="bg-slate-900 border border-slate-600 text-white text-xs rounded-lg px-3 py-2 outline-none">
                 <option value="all">Todos los Analistas</option>
                 {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
             </select>
             <button onClick={generateOperationalReport} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded-lg text-xs font-medium transition-colors">
                 <Printer className="w-4 h-4" /> Reporte Operativo
             </button>
         </div>
      </div>

      {/* Notifications Area */}
      {notifications.length > 0 && (
        <div className="bg-slate-800 border border-emerald-500/30 rounded-xl p-4">
            <h4 className="text-emerald-400 font-bold text-sm flex items-center mb-2">
                <Bell className="w-4 h-4 mr-2" /> Notificaciones Automáticas (Simulación)
            </h4>
            <div className="space-y-1 max-h-32 overflow-y-auto">
                {notifications.map((n, i) => (
                    <div key={i} className="text-xs text-slate-300 border-l-2 border-slate-600 pl-2 py-1">{n}</div>
                ))}
            </div>
        </div>
      )}

      {/* KPIs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-800 p-5 rounded-xl border border-slate-700 relative overflow-hidden">
          <div className="absolute right-2 top-2 text-slate-700"><ClipboardList className="w-16 h-16 opacity-10" /></div>
          <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">Total Tareas</p>
          <p className="text-3xl font-bold text-white mt-1">{kpiData.total}</p>
          <div className="mt-2 text-xs text-emerald-400">Filtrado por periodo</div>
        </div>
        <div className="bg-slate-800 p-5 rounded-xl border border-slate-700 relative overflow-hidden">
          <div className="absolute right-2 top-2 text-slate-700"><Clock className="w-16 h-16 opacity-10" /></div>
          <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">Horas Consumidas</p>
          <p className="text-3xl font-bold text-blue-400 mt-1">{kpiData.totalHours} <span className="text-sm text-slate-500">hrs</span></p>
          <div className="mt-2 text-xs text-slate-400">Total acumulado</div>
        </div>
        <div className="bg-slate-800 p-5 rounded-xl border border-slate-700 relative overflow-hidden">
          <div className="absolute right-2 top-2 text-slate-700"><Activity className="w-16 h-16 opacity-10" /></div>
          <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">Tiempo Promedio</p>
          <p className="text-3xl font-bold text-amber-400 mt-1">{kpiData.avgMinutes} <span className="text-sm text-slate-500">min</span></p>
          <div className="mt-2 text-xs text-slate-400">Por tarea ejecutada</div>
        </div>
        <div className="bg-slate-800 p-5 rounded-xl border border-slate-700 relative overflow-hidden">
           <div className="absolute right-2 top-2 text-slate-700"><CheckCircle className="w-16 h-16 opacity-10" /></div>
          <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">Efectividad</p>
          <p className="text-3xl font-bold text-emerald-400 mt-1">{kpiData.total > 0 ? ((kpiData.completed / kpiData.total) * 100).toFixed(0) : 0}%</p>
          <div className="mt-2 text-xs text-slate-400">Tasa de completitud</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Chart */}
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
          <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider">Estado de Actividades</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusChartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {statusChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Analyst Workload Chart */}
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
          <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider">Carga por Analista (Horas)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analystTimeData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                <XAxis type="number" stroke="#94a3b8" />
                <YAxis dataKey="name" type="category" width={100} stroke="#94a3b8" style={{fontSize: '12px'}} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }} cursor={{fill: '#334155', opacity: 0.4}}/>
                <Bar dataKey="horas" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const ClientManager = () => {
  const [clients, setClients] = useState<Client[]>(Storage.getClients());
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<Partial<Client>>({});

  const handleSave = () => {
    if (!formData.name) return;
    const newClient: Client = {
      id: formData.id || Storage.generateUUID(),
      name: formData.name,
      industry: formData.industry || 'Tecnología',
      contactEmail: formData.contactEmail || '',
      logoUrl: formData.logoUrl || '',
      createdAt: formData.createdAt || new Date().toISOString()
    };
    Storage.saveClient(newClient);
    setClients(Storage.getClients());
    setShowForm(false);
    setFormData({});
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Gestión de Clientes</h2>
        <button onClick={() => setShowForm(true)} className="flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors">
          <Plus className="w-4 h-4 mr-2" /> Nuevo Cliente
        </button>
      </div>
      {showForm && (
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 animate-in fade-in slide-in-from-top-4">
          <h3 className="text-lg font-semibold text-white mb-4">Detalles del Cliente</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="space-y-1">
                <label className="text-xs text-slate-400">Nombre Empresa</label>
                <input className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} />
            </div>
            <div className="space-y-1">
                <label className="text-xs text-slate-400">Industria</label>
                <input className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white" value={formData.industry || ''} onChange={e => setFormData({...formData, industry: e.target.value})} />
            </div>
            <div className="space-y-1">
                <label className="text-xs text-slate-400">Email de Contacto</label>
                <input className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white" value={formData.contactEmail || ''} onChange={e => setFormData({...formData, contactEmail: e.target.value})} />
            </div>
             <div className="space-y-1">
                <label className="text-xs text-slate-400">Logo URL (Opcional)</label>
                <input className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white" placeholder="https://ejemplo.com/logo.png" value={formData.logoUrl || ''} onChange={e => setFormData({...formData, logoUrl: e.target.value})} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-slate-400 hover:text-white">Cancelar</button>
            <button onClick={handleSave} className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-500">Guardar Cliente</button>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {clients.map(client => (
          <div key={client.id} className="bg-slate-800 p-6 rounded-xl border border-slate-700 hover:border-emerald-500/50 transition-colors relative overflow-hidden">
             <div className="flex justify-between items-start mb-4 relative z-10">
                <div className="p-3 bg-emerald-900/30 rounded-lg text-emerald-400 border border-emerald-800/50">
                  {client.logoUrl ? (
                      <img src={client.logoUrl} alt={client.name} className="w-6 h-6 object-contain" />
                  ) : (
                      <Users className="w-6 h-6" />
                  )}
                </div>
                <button onClick={() => {setFormData(client); setShowForm(true);}} className="text-slate-500 hover:text-white"><Edit3 className="w-4 h-4"/></button>
             </div>
             <h3 className="text-xl font-bold text-white relative z-10">{client.name}</h3>
             <p className="text-slate-400 text-sm mt-1 relative z-10">{client.industry}</p>
             <div className="mt-4 pt-4 border-t border-slate-700 text-sm text-slate-500 relative z-10">
               Contacto: {client.contactEmail || 'N/A'}
             </div>
             {client.logoUrl && <img src={client.logoUrl} className="absolute -bottom-4 -right-4 w-32 h-32 opacity-5 grayscale" />}
          </div>
        ))}
      </div>
    </div>
  );
};

const ActivityTemplateManager = () => {
  const [templates, setTemplates] = useState<ActivityTemplate[]>(Storage.getActivityTemplates());
  const [isEditing, setIsEditing] = useState(false);
  const [currentTemplate, setCurrentTemplate] = useState<Partial<ActivityTemplate>>({});
  
  const availableIcons = Object.keys(IconMap);

  const handleSave = () => {
    if (!currentTemplate.Actividad || !currentTemplate.ID) return;
    const newTemplate = {
      ...currentTemplate,
      isCustom: true,
      iconName: currentTemplate.iconName || 'Shield'
    } as ActivityTemplate;
    Storage.saveCustomTemplate(newTemplate);
    setTemplates(Storage.getActivityTemplates());
    setIsEditing(false);
    setCurrentTemplate({});
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Catálogo de Actividades</h2>
        <button 
          onClick={() => {
            setIsEditing(true); 
            setCurrentTemplate({ ID: `ACT-CUST-${Date.now().toString().slice(-4)}`, Frecuencia: 'Mensual', Ejecutor: 'vSecOps', iconName: 'Shield' });
          }} 
          className="flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg"
        >
          <Plus className="w-4 h-4 mr-2" /> Crear Actividad
        </button>
      </div>

      {isEditing && (
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 mb-6">
           <h3 className="text-lg font-semibold text-white mb-4">Definir Nueva Actividad</h3>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="space-y-1">
               <label className="text-xs text-slate-400">ID (Único)</label>
               <input className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white" value={currentTemplate.ID} onChange={e => setCurrentTemplate({...currentTemplate, ID: e.target.value})} />
             </div>
             <div className="space-y-1">
               <label className="text-xs text-slate-400">Nombre de la Actividad</label>
               <input className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white" value={currentTemplate.Actividad} onChange={e => setCurrentTemplate({...currentTemplate, Actividad: e.target.value})} />
             </div>
             <div className="space-y-1">
                <label className="text-xs text-slate-400">Seleccionar Icono</label>
                <div className="grid grid-cols-8 gap-2 h-24 overflow-y-auto bg-slate-900 p-2 rounded border border-slate-600">
                    {availableIcons.map(iconName => (
                        <button 
                          key={iconName} 
                          onClick={() => setCurrentTemplate({...currentTemplate, iconName})}
                          className={`p-1 rounded flex items-center justify-center hover:bg-slate-700 ${currentTemplate.iconName === iconName ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}
                          title={iconName}
                        >
                           <DynamicIcon name={iconName} className="w-5 h-5" />
                        </button>
                    ))}
                </div>
             </div>
             <div className="space-y-1">
               <label className="text-xs text-slate-400">Frecuencia Sugerida</label>
               <select className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white" value={currentTemplate.Frecuencia} onChange={e => setCurrentTemplate({...currentTemplate, Frecuencia: e.target.value})}>
                 <option>Semanal</option><option>Mensual</option><option>Trimestral</option><option>Semestral</option><option>Anual</option>
               </select>
             </div>
             <div className="space-y-1 md:col-span-2">
               <label className="text-xs text-slate-400">Descripción</label>
               <textarea className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white" value={currentTemplate["Descripción de la Actividad"]} onChange={e => setCurrentTemplate({...currentTemplate, "Descripción de la Actividad": e.target.value})} />
             </div>
           </div>
           <div className="mt-4 flex justify-end gap-2">
             <button onClick={() => setIsEditing(false)} className="px-3 py-2 text-slate-400">Cancelar</button>
             <button onClick={handleSave} className="px-3 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-500">Guardar</button>
           </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {templates.map(t => (
          <div key={t.ID} className="bg-slate-800 p-4 rounded-lg border border-slate-700 flex flex-col justify-between">
             <div>
               <div className="flex justify-between items-start">
                 <div className="flex items-center gap-3">
                    <div className="bg-slate-700 p-2 rounded text-emerald-400">
                        <DynamicIcon name={t.iconName} className="w-5 h-5" />
                    </div>
                    <h4 className="font-bold text-white">{t.Actividad}</h4>
                 </div>
                 {t.isCustom && <span className="text-[10px] bg-emerald-900 text-emerald-400 px-2 py-0.5 rounded-full">Custom</span>}
               </div>
               <p className="text-xs text-slate-500 mt-1 ml-11">{t.ID} • {t.Dominio}</p>
               <p className="text-sm text-slate-300 mt-2 ml-11">{t["Descripción de la Actividad"]}</p>
             </div>
             <div className="mt-3 pt-3 border-t border-slate-700/50 text-xs text-slate-400 flex justify-between ml-11">
                <span>Frecuencia: {t.Frecuencia}</span>
                <span>Entregable: {t["Tipo de Entregable"]}</span>
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const ScheduleManager = ({ onNavigateToExecution }: { onNavigateToExecution: (scheduleId: string, date: string) => void }) => {
  const [clients] = useState(Storage.getClients());
  const [selectedClient, setSelectedClient] = useState<string>(clients[0]?.id || '');
  const [schedules, setSchedules] = useState<ScheduledActivity[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('calendar');
  const [showAddModal, setShowAddModal] = useState(false);
  const [availableTemplates] = useState(Storage.getActivityTemplates());
  const [users] = useState(Storage.getUsers());
  const [executions] = useState(Storage.getExecutions());
  const [activitySearch, setActivitySearch] = useState('');

  const [newSchedule, setNewSchedule] = useState<Partial<ScheduledActivity>>({
    customFrequency: 'Mensual',
    startDate: new Date().toISOString().split('T')[0],
  });

  const refreshSchedules = () => {
    if (selectedClient) {
        const all = Storage.getSchedules();
        setSchedules(all.filter(s => s.clientId === selectedClient));
    } else {
        setSchedules([]);
    }
  };

  useEffect(() => {
    refreshSchedules();
  }, [selectedClient, showAddModal]);

  const handleAddSchedule = () => {
    if (!selectedClient || !newSchedule.templateId || !newSchedule.assignedUserId || !newSchedule.startDate) return;
    
    const dateParts = newSchedule.startDate.split('-');
    const safeDate = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]), 12, 0, 0);
    
    const schedule: ScheduledActivity = {
      id: Storage.generateUUID(),
      clientId: selectedClient,
      templateId: newSchedule.templateId,
      customFrequency: newSchedule.customFrequency || 'Mensual',
      assignedUserId: newSchedule.assignedUserId,
      startDate: safeDate.toISOString()
    };

    Storage.saveSchedule(schedule);
    setShowAddModal(false);
    setNewSchedule({ customFrequency: 'Mensual', startDate: new Date().toISOString().split('T')[0] });
    setActivitySearch('');
    
    const assignedUser = users.find(u => u.id === schedule.assignedUserId);
    if(assignedUser && assignedUser.email) {
        Storage.logAction('Sistema', `Notificación enviada a ${assignedUser.email}`, 'info');
        alert(`Actividad programada. Se envió correo a: ${assignedUser.email}`);
    } else {
        alert("Actividad programada. (El usuario asignado no tiene email configurado).");
    }
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation(); 
    if(window.confirm("¿Estás seguro de eliminar esta planificación?")) {
      Storage.deleteSchedule(id);
      setSchedules(prevSchedules => prevSchedules.filter(s => s.id !== id));
    }
  }

  const getExecutionStatusForDate = (scheduleId: string, date: Date) => {
      const dateStr = date.toISOString().split('T')[0];
      const execution = executions.find(e => e.scheduleId === scheduleId && e.scheduledDate && e.scheduledDate.split('T')[0] === dateStr);
      const legacyExecution = !execution ? executions.find(e => e.scheduleId === scheduleId && e.executionDate.split('T')[0] === dateStr) : null;
      return execution || legacyExecution;
  };
  
  const getNextExecutionDate = (schedule: ScheduledActivity) => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 2);
      const occurrences = generateOccurrences(schedule, futureDate);
      const todayStr = new Date().toISOString().split('T')[0];
      const next = occurrences.find(d => d.toISOString().split('T')[0] >= todayStr);
      return next ? next.toLocaleDateString() : 'Terminado';
  };

  const filteredTemplates = availableTemplates.filter(t => t.Actividad.toLowerCase().includes(activitySearch.toLowerCase()));

  const CalendarView = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
    const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay(); 
    const days = [];
    for(let i = 0; i < firstDay; i++) days.push(null);
    for(let i = 1; i <= daysInMonth; i++) days.push(new Date(currentDate.getFullYear(), currentDate.getMonth(), i));

    const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    const handleDayClick = (task: ScheduledActivity, date: Date) => { onNavigateToExecution(task.id, date.toISOString()); };
    const getClientInfo = (clientId: string) => clients.find(c => c.id === clientId);

    return (
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
         <div className="flex justify-between items-center mb-4">
            <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth()-1, 1))} className="p-2 hover:bg-slate-700 rounded"><ChevronLeft /></button>
            <h3 className="text-xl font-bold text-white">{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</h3>
            <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth()+1, 1))} className="p-2 hover:bg-slate-700 rounded"><ChevronRight /></button>
         </div>
         <div className="grid grid-cols-7 gap-1 text-center mb-2">
           {['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'].map(d => <div key={d} className="text-xs text-slate-500 uppercase font-bold">{d}</div>)}
         </div>
         <div className="grid grid-cols-7 gap-1 bg-slate-900 p-1 rounded-lg">
            {days.map((date, idx) => {
               if (!date) return <div key={idx} className="h-24 md:h-32 bg-slate-900/50"></div>;
               const dateStr = date.toISOString().split('T')[0];
               const isToday = new Date().toISOString().split('T')[0] === dateStr;
               const dayTasks = schedules.filter(s => {
                   const occurrences = generateOccurrences(s, new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0));
                   return occurrences.some(occ => occ.toISOString().split('T')[0] === dateStr);
               });
               return (
                 <div key={idx} className={`h-24 md:h-32 bg-slate-800 border border-slate-700 p-1 rounded hover:bg-slate-750 transition overflow-y-auto ${isToday ? 'ring-1 ring-emerald-500' : ''}`}>
                    <div className="text-right text-xs text-slate-500 mb-1">{date.getDate()}</div>
                    {dayTasks.map(task => {
                      const tmpl = availableTemplates.find(t => t.ID === task.templateId);
                      const exec = getExecutionStatusForDate(task.id, date);
                      const isDone = exec && exec.status === 'Completado';
                      const client = getClientInfo(task.clientId);
                      return (
                        <div 
                            key={task.id} 
                            onClick={(e) => { e.stopPropagation(); handleDayClick(task, date); }}
                            className={`mb-1 px-1.5 py-1 border-l-2 rounded text-[10px] truncate cursor-pointer hover:brightness-110 flex items-center gap-1 ${isDone ? 'bg-emerald-900/30 border-emerald-500 text-emerald-200' : 'bg-slate-700 border-slate-500 text-slate-300'}`}
                        >
                          <DynamicIcon name={tmpl?.iconName} className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{tmpl?.Actividad}</span>
                          {client?.logoUrl && <img src={client.logoUrl} className="w-3 h-3 rounded-full object-contain bg-white/10 ml-auto" />}
                        </div>
                      )
                    })}
                 </div>
               )
            })}
         </div>
      </div>
    )
  };

  if (clients.length === 0) return <div className="text-slate-400">Por favor agrega un cliente primero.</div>;
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4">
           <h2 className="text-2xl font-bold text-white">Planificación</h2>
           <div className="bg-slate-800 rounded-lg p-1 flex">
              <button onClick={() => setViewMode('list')} className={`px-3 py-1 rounded text-sm ${viewMode === 'list' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}><List className="w-4 h-4"/></button>
              <button onClick={() => setViewMode('calendar')} className={`px-3 py-1 rounded text-sm ${viewMode === 'calendar' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}><Calendar className="w-4 h-4"/></button>
           </div>
        </div>
        <div className="flex gap-2">
            <select className="bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-lg outline-none" value={selectedClient} onChange={(e) => setSelectedClient(e.target.value)}>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button onClick={() => setShowAddModal(true)} className="flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg">
              <Plus className="w-4 h-4 mr-2" /> Programar Actividad
            </button>
        </div>
      </div>
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
           <div className="bg-slate-800 rounded-xl max-w-md w-full p-6 border border-slate-700 shadow-2xl">
              <h3 className="text-lg font-bold text-white mb-4">Nueva Tarea Programada</h3>
              <div className="space-y-4">
                 <div>
                    <label className="text-xs text-slate-400 mb-1 block">Buscar Actividad (con Icono)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-4 w-4 text-slate-500" />
                      </div>
                      <input 
                        type="text" 
                        placeholder="Filtrar por nombre..." 
                        className="w-full bg-slate-900 border border-slate-600 rounded-t-lg pl-10 px-3 py-2 text-white text-sm outline-none focus:border-emerald-500 border-b-0"
                        value={activitySearch}
                        onChange={(e) => setActivitySearch(e.target.value)} 
                      />
                      <div className="h-48 overflow-y-auto bg-slate-900 border border-slate-600 rounded-b-lg p-1 space-y-1">
                        {filteredTemplates.map(t => (
                          <div 
                            key={t.ID} 
                            onClick={() => setNewSchedule({...newSchedule, templateId: t.ID})}
                            className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-colors ${newSchedule.templateId === t.ID ? 'bg-emerald-600 text-white' : 'hover:bg-slate-800 text-slate-300'}`}
                          >
                            <div className={`p-1.5 rounded shrink-0 ${newSchedule.templateId === t.ID ? 'bg-white/20' : 'bg-slate-800 text-emerald-500'}`}>
                                <DynamicIcon name={t.iconName} className="w-4 h-4" />
                            </div>
                            <span className="text-sm truncate">{t.Actividad}</span>
                          </div>
                        ))}
                        {filteredTemplates.length === 0 && <div className="p-2 text-xs text-slate-500 text-center">No se encontraron actividades</div>}
                      </div>
                    </div>
                 </div>
                 <div>
                    <label className="text-xs text-slate-400">Frecuencia</label>
                    <select className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white" value={newSchedule.customFrequency} onChange={e => setNewSchedule({...newSchedule, customFrequency: e.target.value})}>
                       <option>Semanal</option><option>Mensual</option><option>Trimestral</option><option>Semestral</option><option>Anual</option>
                    </select>
                 </div>
                 <div>
                    <label className="text-xs text-slate-400">Responsable</label>
                    <select className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white" onChange={e => setNewSchedule({...newSchedule, assignedUserId: e.target.value})}>
                       <option value="">Seleccionar...</option>
                       {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
                    </select>
                 </div>
                 <div>
                    <label className="text-xs text-slate-400">Fecha Inicio</label>
                    <input type="date" className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white" value={newSchedule.startDate} onChange={e => setNewSchedule({...newSchedule, startDate: e.target.value})} />
                 </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                 <button onClick={() => setShowAddModal(false)} className="px-4 py-2 text-slate-400">Cancelar</button>
                 <button onClick={handleAddSchedule} className="px-4 py-2 bg-emerald-600 text-white rounded">Guardar</button>
              </div>
           </div>
        </div>
      )}
      {viewMode === 'calendar' ? <CalendarView /> : (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-900/50 text-slate-400 uppercase font-medium">
              <tr>
                <th className="px-6 py-4">Actividad (Rutinas Activas: {schedules.length})</th>
                <th className="px-6 py-4">Frecuencia</th>
                <th className="px-6 py-4">Inicio Serie</th>
                <th className="px-6 py-4">Siguiente Ejecución</th>
                <th className="px-6 py-4">Responsable</th>
                <th className="px-6 py-4">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {schedules.map(schedule => {
                const template = availableTemplates.find(t => t.ID === schedule.templateId);
                const assignedUser = users.find(u => u.id === schedule.assignedUserId);
                return (
                  <tr key={schedule.id} className="hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                          <DynamicIcon name={template?.iconName} className="w-4 h-4 text-emerald-400" />
                          <span className="font-medium text-white">{template?.Actividad || 'Desconocida'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4"><span className="px-2 py-1 bg-slate-700 rounded text-xs">{schedule.customFrequency}</span></td>
                    <td className="px-6 py-4">{new Date(schedule.startDate).toLocaleDateString()}</td>
                    <td className="px-6 py-4 font-bold text-emerald-400">{getNextExecutionDate(schedule)}</td>
                    <td className="px-6 py-4">
                         {assignedUser ? (
                           <div className="flex items-center gap-2">
                              <div className="w-5 h-5 rounded-full bg-emerald-800 flex items-center justify-center text-xs">{assignedUser.name.charAt(0)}</div>
                              <span>{assignedUser.name}</span>
                           </div>
                         ) : '-'}
                    </td>
                    <td className="px-6 py-4 flex gap-2">
                       <button 
                            onClick={(e) => handleDelete(e, schedule.id)} 
                            className="p-2 text-red-400 hover:bg-red-900/30 rounded hover:text-red-300 transition-colors z-10 relative" 
                            title="Eliminar Planificación"
                        >
                            <Trash2 className="w-4 h-4" />
                       </button>
                    </td>
                  </tr>
                );
              })}
              {schedules.length === 0 && <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-500">No hay actividades programadas para este cliente.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const ExecutionManager = ({ currentUser, preSelected }: { currentUser: User, preSelected?: {scheduleId: string, date: string} | null }) => {
  const [clients] = useState(Storage.getClients());
  const [selectedClient, setSelectedClient] = useState<string>(clients[0]?.id || '');
  const [view, setView] = useState<'list' | 'perform'>('list');
  const [activeSchedule, setActiveSchedule] = useState<ScheduledActivity | null>(null);
  const [activeDate, setActiveDate] = useState<string>('');
  const [existingExecutionId, setExistingExecutionId] = useState<string | null>(null);
  const [templates] = useState(Storage.getActivityTemplates());
  const [findings, setFindings] = useState('');
  const [status, setStatus] = useState<'Completado' | 'Pendiente' | 'En Progreso' | 'Fallido'>('Completado');
  const [file, setFile] = useState<string>('');
  
  const [startTime, setStartTime] = useState<string>('');
  const [endTime, setEndTime] = useState<string>('');

  useEffect(() => {
      if (preSelected) {
          const schedules = Storage.getSchedules();
          const sch = schedules.find(s => s.id === preSelected.scheduleId);
          if (sch) {
              setSelectedClient(sch.clientId);
              const allExecs = Storage.getExecutions();
              const exec = allExecs.find(e => e.scheduleId === sch.id && e.scheduledDate?.split('T')[0] === preSelected.date.split('T')[0]);
              handleExecute(sch, preSelected.date, exec);
          }
      }
  }, [preSelected]);

  const chronologicalTasks = useMemo(() => {
      const schedules = Storage.getSchedules().filter(s => s.clientId === selectedClient);
      const allExecutions = Storage.getExecutions();
      const tasks: { schedule: ScheduledActivity, date: Date, isDone: boolean, execution?: ActivityExecution }[] = [];
      const futureLimit = new Date();
      futureLimit.setMonth(futureLimit.getMonth() + 6);

      schedules.forEach(sch => {
          const dates = generateOccurrences(sch, futureLimit);
          dates.forEach(d => {
              const dStr = d.toISOString().split('T')[0];
              const exec = allExecutions.find(e => e.scheduleId === sch.id && e.scheduledDate === d.toISOString());
              const legacyExec = !exec ? allExecutions.find(e => e.scheduleId === sch.id && e.executionDate.split('T')[0] === dStr) : null;
              const finalExec = exec || legacyExec;
              if (!finalExec) {
                  tasks.push({ schedule: sch, date: d, isDone: false });
              }
          });
      });
      return tasks.sort((a,b) => a.date.getTime() - b.date.getTime());
  }, [selectedClient, view]);

  const handleExecute = (schedule: ScheduledActivity, dateIso: string, existingExecution?: ActivityExecution) => {
    setActiveSchedule(schedule);
    setActiveDate(dateIso);
    setView('perform');
    if (existingExecution) {
        setFindings(existingExecution.findings);
        setStatus(existingExecution.status);
        setExistingExecutionId(existingExecution.id);
        setStartTime(toLocalISOString(existingExecution.startTime));
        setEndTime(toLocalISOString(existingExecution.endTime));
    } else {
        setFindings('');
        setStatus('Completado');
        setExistingExecutionId(null);
        const now = new Date();
        // Set current local time for start time
        setStartTime(toLocalISOString(now.toISOString()));
        setEndTime('');
    }
  };

  const saveExecution = () => {
    if (!activeSchedule) return;
    
    let duration = 0;
    // When saving, we use the input values which are local time strings.
    // We should convert them back to ISO strings (UTC) for storage or keep them if system assumes local.
    // For consistency, let's store them as standard ISO strings.
    const startObj = startTime ? new Date(startTime) : null;
    const endObj = endTime ? new Date(endTime) : null;

    if(startObj && endObj) {
        if(endObj < startObj) {
            alert("La hora de fin no puede ser anterior a la hora de inicio.");
            return;
        }
        duration = Math.round((endObj.getTime() - startObj.getTime()) / 60000); // Minutes
    }

    const execution: ActivityExecution = {
      id: existingExecutionId || Storage.generateUUID(),
      scheduleId: activeSchedule.id,
      clientId: activeSchedule.clientId,
      templateId: activeSchedule.templateId,
      executedByUserId: currentUser.id,
      executionDate: new Date().toISOString(),
      scheduledDate: activeDate,
      startTime: startObj?.toISOString(),
      endTime: endObj?.toISOString(),
      durationMinutes: duration,
      status,
      findings,
      notes: '',
      artifacts: file ? [file] : []
    };
    Storage.saveExecution(execution);
    setView('list');
    alert('Actividad registrada/actualizada exitosamente.');
  };

  const clientInfo = clients.find(c => c.id === selectedClient);

  if (view === 'perform' && activeSchedule) {
    const template = templates.find(t => t.ID === activeSchedule.templateId);
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in zoom-in-95 duration-200">
        <button onClick={() => setView('list')} className="text-slate-400 hover:text-white flex items-center mb-4">
           <ChevronRight className="w-4 h-4 rotate-180 mr-1" /> Volver a la lista
        </button>
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-8">
           <div className="flex justify-between items-start mb-6">
              <div>
                 <div className="flex items-center gap-3 mb-2">
                     <span className="bg-slate-900 text-slate-400 px-2 py-1 rounded text-xs">{new Date(activeDate).toLocaleDateString()}</span>
                     {existingExecutionId && <span className="text-emerald-400 text-xs border border-emerald-500/30 px-2 py-1 rounded">Modo Edición</span>}
                 </div>
                 <div className="flex items-center gap-3">
                    <DynamicIcon name={template?.iconName} className="w-8 h-8 text-emerald-500" />
                    <h2 className="text-2xl font-bold text-white">{template?.Actividad}</h2>
                 </div>
                 <p className="text-emerald-500 font-medium mt-1 ml-11">{template?.ID} • {template?.Dominio}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                  <span className="px-3 py-1 bg-slate-700 rounded-full text-xs text-slate-300 border border-slate-600">CIS: {template?.['Control CIS'] || 'N/A'}</span>
                  {clientInfo?.logoUrl && <img src={clientInfo.logoUrl} className="w-8 h-8 object-contain bg-white/10 rounded p-1" title={clientInfo.name}/>}
              </div>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 bg-slate-900/50 p-4 rounded-lg border border-slate-700/50">
               <div>
                   <label className="block text-xs text-slate-400 mb-1 font-bold">HORA INICIO</label>
                   <input type="datetime-local" className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-white text-sm" value={startTime} onChange={e => setStartTime(e.target.value)} />
               </div>
               <div>
                   <label className="block text-xs text-slate-400 mb-1 font-bold">HORA FIN</label>
                   <input type="datetime-local" className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-white text-sm" value={endTime} onChange={e => setEndTime(e.target.value)} />
               </div>
               <div className="md:col-span-2 text-xs text-slate-500 flex items-center justify-end">
                  <Clock className="w-3 h-3 mr-1" />
                  Tiempo calculado: {startTime && endTime ? Math.round((new Date(endTime).getTime() - new Date(startTime).getTime()) / 60000) : 0} minutos
               </div>
           </div>

           <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Hallazgos / Contenido del Informe</label>
                <textarea 
                  className="w-full h-48 bg-slate-900 border border-slate-700 rounded-lg p-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Escribe los detalles técnicos aquí..."
                  value={findings}
                  onChange={e => setFindings(e.target.value)}
                ></textarea>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Estado Final</label>
                    <select 
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                      value={status}
                      onChange={(e: any) => setStatus(e.target.value)}
                    >
                      <option value="Completado">Completado Exitosamente</option>
                      <option value="Pendiente">Parcialmente Completado</option>
                      <option value="En Progreso">En Progreso</option>
                      <option value="Fallido">Fallido / Bloqueado</option>
                    </select>
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Adjuntar Evidencia</label>
                    <input type="file" className="block w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-emerald-900/30 file:text-emerald-400 hover:file:bg-emerald-900/50" onChange={(e) => setFile(e.target.files?.[0]?.name || '')}/>
                 </div>
              </div>
           </div>
           <div className="mt-8 pt-6 border-t border-slate-700 flex justify-end">
              <button onClick={saveExecution} className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg flex items-center shadow-lg shadow-emerald-900/20">
                <Save className="w-5 h-5 mr-2" /> {existingExecutionId ? 'Actualizar Informe' : 'Registrar Actividad'}
              </button>
           </div>
        </div>
      </div>
    );
  }

  return (
     <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Ejecución de Tareas Pendientes</h2>
        <select className="bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-lg outline-none" value={selectedClient} onChange={(e) => setSelectedClient(e.target.value)}>
          {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-2">
            <h3 className="text-slate-400 text-sm font-bold uppercase tracking-wider">Próximas Tareas</h3>
            {clientInfo?.logoUrl && <img src={clientInfo.logoUrl} className="w-5 h-5 object-contain" title={clientInfo.name} />}
        </div>
        {chronologicalTasks.length === 0 && <p className="text-slate-500 italic py-4">No hay tareas pendientes programadas.</p>}
        {chronologicalTasks.map((task, idx) => {
          const template = templates.find(t => t.ID === task.schedule.templateId);
          const isOverdue = new Date() > new Date(task.date) && new Date().getDate() !== task.date.getDate();
          const isToday = new Date().toDateString() === task.date.toDateString();
          return (
            <div key={`${task.schedule.id}-${idx}`} className={`bg-slate-800 p-4 rounded-xl border ${isToday ? 'border-emerald-500/50' : 'border-slate-700'} flex items-center justify-between hover:bg-slate-800/80 transition-colors`}>
              <div className="flex items-center gap-4">
                 <div className={`flex flex-col items-center justify-center w-12 h-12 rounded-lg ${isOverdue ? 'bg-red-900/20 text-red-400' : (isToday ? 'bg-emerald-900/20 text-emerald-400' : 'bg-slate-700 text-slate-400')}`}>
                    <span className="text-lg font-bold">{task.date.getDate()}</span>
                    <span className="text-[10px] uppercase">{task.date.toLocaleDateString('es-ES', { month: 'short' })}</span>
                 </div>
                 <div>
                    <div className="flex items-center gap-2">
                        <DynamicIcon name={template?.iconName} className="w-5 h-5 text-emerald-500" />
                        <h4 className="font-semibold text-white">{template?.Actividad}</h4>
                        {clientInfo?.logoUrl && <img src={clientInfo.logoUrl} className="w-4 h-4 object-contain" />}
                    </div>
                    <p className="text-xs text-slate-400">{template?.ID} • {task.schedule.customFrequency}</p>
                    {isOverdue && <span className="flex items-center text-red-400 text-xs mt-1"><AlertTriangle className="w-3 h-3 mr-1"/> Atrasada</span>}
                 </div>
              </div>
              <button onClick={() => handleExecute(task.schedule, task.date.toISOString())} className="px-4 py-2 bg-emerald-600/90 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium shadow-lg shadow-emerald-900/20">Ejecutar</button>
            </div>
          );
        })}
      </div>
     </div>
  );
};

const AuditManager = () => {
  const [logs] = useState<AuditLog[]>(Storage.getLogs());
  const [filterUser, setFilterUser] = useState('');
  const [filterAction, setFilterAction] = useState('');
  const [users] = useState(Storage.getUsers());

  const filteredLogs = logs.filter(log => {
     const matchUser = filterUser ? log.userId === filterUser : true;
     const matchAction = filterAction ? log.action.toLowerCase().includes(filterAction.toLowerCase()) : true;
     return matchUser && matchAction;
  });

  return (
    <div className="space-y-6">
       <h2 className="text-2xl font-bold text-white">Auditoría del Sistema</h2>
       <div className="bg-slate-800 p-4 rounded-lg border border-slate-700 flex gap-4">
          <div className="relative">
              <Users className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <select className="bg-slate-900 border border-slate-600 rounded-lg pl-10 pr-4 py-2 text-white text-sm outline-none" value={filterUser} onChange={e => setFilterUser(e.target.value)}>
                 <option value="">Todos los Usuarios</option>
                 {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
              </select>
          </div>
          <div className="relative flex-1">
              <Filter className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <input 
                className="w-full bg-slate-900 border border-slate-600 rounded-lg pl-10 pr-4 py-2 text-white text-sm outline-none" 
                placeholder="Filtrar por acción (ej: Login, Tarea, Cliente)..."
                value={filterAction}
                onChange={e => setFilterAction(e.target.value)}
              />
          </div>
       </div>
       
       <div className="bg-slate-900 rounded-xl border border-slate-700 overflow-hidden font-mono text-sm">
          <table className="w-full text-left">
             <thead className="bg-slate-800 text-slate-400 border-b border-slate-700">
                <tr>
                   <th className="px-4 py-3">Fecha/Hora</th>
                   <th className="px-4 py-3">Usuario</th>
                   <th className="px-4 py-3">Rol</th>
                   <th className="px-4 py-3">Acción</th>
                   <th className="px-4 py-3">Detalle</th>
                </tr>
             </thead>
             <tbody className="divide-y divide-slate-800">
                {filteredLogs.map(log => {
                   const u = users.find(usr => usr.id === log.userId);
                   const isError = log.severity === 'error';
                   const isWarn = log.severity === 'warning';
                   return (
                      <tr key={log.id} className={`hover:bg-slate-800/50 ${isError ? 'bg-red-900/10 text-red-300' : (isWarn ? 'bg-amber-900/10 text-amber-300' : 'text-slate-300')}`}>
                         <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500">{new Date(log.timestamp).toLocaleString()}</td>
                         <td className="px-4 py-3 font-bold">{u ? u.name : (log.userId === 'Sistema' ? '🤖 Sistema' : log.userId)}</td>
                         <td className="px-4 py-3 text-xs">{log.userRole || 'N/A'}</td>
                         <td className="px-4 py-3 font-medium">{log.action}</td>
                         <td className="px-4 py-3 text-xs opacity-80 truncate max-w-xs" title={log.details}>{log.details}</td>
                      </tr>
                   );
                })}
             </tbody>
          </table>
          {filteredLogs.length === 0 && <div className="p-8 text-center text-slate-500">No se encontraron registros de auditoría.</div>}
       </div>
    </div>
  );
};

const ReportsManager = ({ onNavigateToExecution }: { onNavigateToExecution: (scheduleId: string, date: string) => void }) => {
  const [activeTab, setActiveTab] = useState<'history' | 'builder'>('history');
  const [clients] = useState(Storage.getClients());
  const [executions] = useState(Storage.getExecutions());
  const [templates] = useState(Storage.getActivityTemplates());
  const [selectedClient, setSelectedClient] = useState<string>(clients[0]?.id || '');
  const [reportTemplates, setReportTemplates] = useState<ReportTemplate[]>(Storage.getReportTemplates());
  const [currentReportTemplate, setCurrentReportTemplate] = useState<Partial<ReportTemplate>>({
     name: 'Plantilla Estándar', headerTitle: 'REPORTE TÉCNICO DE SEGURIDAD', headerColor: '#047857', footerText: 'Confidencial - SecOps Nexus', showBorder: true, logoUrl: 'https://cdn-icons-png.flaticon.com/512/272/272354.png'
  });
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [showAttachmentModal, setShowAttachmentModal] = useState(false);
  const [currentAttachments, setCurrentAttachments] = useState<string[]>([]);

  const saveTemplate = () => {
     if(!currentReportTemplate.name) return;
     const newTmpl: ReportTemplate = {
       id: currentReportTemplate.id || Storage.generateUUID(),
       name: currentReportTemplate.name,
       logoUrl: currentReportTemplate.logoUrl || '',
       headerColor: currentReportTemplate.headerColor || '#000000',
       headerTitle: currentReportTemplate.headerTitle || '',
       footerText: currentReportTemplate.footerText || '',
       showBorder: !!currentReportTemplate.showBorder
     };
     Storage.saveReportTemplate(newTmpl);
     setReportTemplates(Storage.getReportTemplates());
     alert("Plantilla guardada");
  };

  const generatePDF = (execution?: ActivityExecution) => {
    const doc = new jsPDF();
    const clientName = clients.find(c => c.id === selectedClient)?.name || 'Cliente Desconocido';
    const rTmpl = reportTemplates.find(t => t.id === selectedTemplateId) || { headerColor: '#1e293b', headerTitle: 'REPORTE SECOPS', footerText: 'Generado por SecOps Nexus', logoUrl: '', showBorder: true };

    if (execution) {
      const actTmpl = templates.find(t => t.ID === execution.templateId);
      doc.setFillColor(rTmpl.headerColor);
      doc.rect(0, 0, 210, 35, 'F');
      if (rTmpl.logoUrl) { try { doc.addImage(rTmpl.logoUrl, 'PNG', 10, 5, 25, 25); } catch(e) {} }
      doc.setTextColor(255); doc.setFontSize(16); doc.text(rTmpl.headerTitle, 40, 20);
      doc.setTextColor(0); doc.setFontSize(10);
      doc.text(`Cliente: ${clientName}`, 14, 45);
      doc.text(`Fecha Ejecución: ${new Date(execution.executionDate).toLocaleDateString()}`, 14, 50);
      doc.text(`Duración: ${execution.durationMinutes || 0} mins`, 100, 50);
      doc.text(`Actividad: ${actTmpl?.Actividad}`, 14, 55);
      doc.text(`Control: ${actTmpl?.["Control CIS"] || 'N/A'}`, 14, 60);
      doc.setDrawColor(200); doc.line(14, 65, 196, 65);
      doc.setFontSize(12); doc.setFont("helvetica", "bold"); doc.text("Hallazgos y Resultados", 14, 75);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10);
      const splitText = doc.splitTextToSize(execution.findings, 180);
      doc.text(splitText, 14, 85);
      let yPos = 85 + (splitText.length * 5) + 10;
      doc.setFont("helvetica", "bold"); doc.text(`Estado Final: ${execution.status}`, 14, yPos);
      doc.setFontSize(8); doc.setTextColor(100); doc.text(rTmpl.footerText + ` | Generado el ${new Date().toLocaleDateString()}`, 105, 285, { align: 'center' });
      doc.save(`Reporte-${actTmpl?.ID}.pdf`);
      Storage.logAction(execution.executedByUserId, `Reporte PDF generado: ${actTmpl?.ID}`, 'info');
    }
  };

  const downloadMockFile = (fileName: string) => {
    const ext = fileName.split('.').pop() || 'txt';
    let mime = 'text/plain';
    if(ext === 'pdf') mime = 'application/pdf';
    if(ext === 'png') mime = 'image/png';
    if(ext === 'jpg') mime = 'image/jpeg';
    
    const content = `Contenido simulado para el archivo: ${fileName}.\n\nEn un sistema real, esto descargaría el archivo desde el servidor.`;
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-6">
      {showAttachmentModal && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
              <div className="bg-slate-800 rounded-xl max-w-md w-full p-6 border border-slate-700 shadow-2xl">
                  <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                      <Paperclip className="w-5 h-5" /> Archivos Adjuntos
                  </h3>
                  {currentAttachments.length === 0 ? (
                      <p className="text-slate-400 text-sm italic">No hay archivos adjuntos.</p>
                  ) : (
                      <ul className="space-y-2">
                          {currentAttachments.map((file, idx) => (
                              <li key={idx} className="flex items-center justify-between p-3 bg-slate-900 rounded border border-slate-700 hover:bg-slate-700 transition cursor-pointer group" onClick={() => downloadMockFile(file)}>
                                  <div className="flex items-center gap-2">
                                      <File className="w-4 h-4 text-emerald-500" />
                                      <span className="text-sm text-slate-200">{file}</span>
                                  </div>
                                  <Download className="w-4 h-4 text-slate-500 group-hover:text-white" />
                              </li>
                          ))}
                      </ul>
                  )}
                  <div className="mt-6 flex justify-end">
                      <button onClick={() => setShowAttachmentModal(false)} className="px-4 py-2 bg-slate-700 text-white rounded hover:bg-slate-600">Cerrar</button>
                  </div>
              </div>
          </div>
      )}

      <div className="flex gap-4 border-b border-slate-700 pb-4">
         <button onClick={() => setActiveTab('history')} className={`px-4 py-2 rounded-lg ${activeTab === 'history' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}>Generar Reportes</button>
         <button onClick={() => setActiveTab('builder')} className={`px-4 py-2 rounded-lg ${activeTab === 'builder' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}>Diseñador de Plantillas</button>
      </div>
      {activeTab === 'builder' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
           <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 space-y-4">
              <h3 className="text-lg font-bold text-white mb-4">Configuración de Plantilla PDF</h3>
              <input className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white" value={currentReportTemplate.name} onChange={e => setCurrentReportTemplate({...currentReportTemplate, name: e.target.value})} placeholder="Nombre config" />
              <input className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white" value={currentReportTemplate.headerTitle} onChange={e => setCurrentReportTemplate({...currentReportTemplate, headerTitle: e.target.value})} placeholder="Título" />
              <input className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white" placeholder="URL Logo" value={currentReportTemplate.logoUrl} onChange={e => setCurrentReportTemplate({...currentReportTemplate, logoUrl: e.target.value})} />
              <input type="color" className="w-full h-10 bg-slate-900 border border-slate-600 rounded cursor-pointer" value={currentReportTemplate.headerColor} onChange={e => setCurrentReportTemplate({...currentReportTemplate, headerColor: e.target.value})} />
              <button onClick={saveTemplate} className="w-full py-2 bg-emerald-600 text-white rounded hover:bg-emerald-500 font-medium">Guardar Plantilla</button>
           </div>
           <div className="bg-white p-8 rounded shadow-lg min-h-[500px] text-black flex flex-col relative">
              <div style={{backgroundColor: currentReportTemplate.headerColor}} className="h-20 w-full absolute top-0 left-0 flex items-center px-8 text-white text-xl font-bold uppercase">
                 {currentReportTemplate.logoUrl && <img src={currentReportTemplate.logoUrl} alt="Logo" className="h-12 w-12 object-contain mr-4 bg-white/10 rounded p-1" />}
                 {currentReportTemplate.headerTitle}
              </div>
           </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
           <div className="lg:col-span-3 flex justify-between items-center bg-slate-800 p-4 rounded-lg border border-slate-700">
              <div className="flex gap-4 items-center">
                 <select className="bg-slate-900 border border-slate-600 text-white px-4 py-2 rounded-lg" value={selectedClient} onChange={(e) => setSelectedClient(e.target.value)}>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                 <select className="bg-slate-900 border border-slate-600 text-white px-4 py-2 rounded-lg" value={selectedTemplateId} onChange={(e) => setSelectedTemplateId(e.target.value)}><option value="">Diseño por defecto</option>{reportTemplates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
              </div>
           </div>
           <div className="lg:col-span-3 space-y-2">
              {executions.filter(e => e.clientId === selectedClient).map(ex => {
                const t = templates.find(temp => temp.ID === ex.templateId);
                return (
                  <div key={ex.id} className="bg-slate-800 p-4 rounded-lg border border-slate-700 flex justify-between items-center hover:bg-slate-750 transition-colors">
                    <div>
                        <div className="flex items-center gap-2">
                            <DynamicIcon name={t?.iconName} className="w-4 h-4 text-emerald-500" />
                            <p className="text-white font-medium">{t?.Actividad || ex.templateId}</p>
                        </div>
                        <div className="flex gap-2 mt-1">
                            <p className="text-xs text-slate-400">{new Date(ex.executionDate).toLocaleString()} • <span className={ex.status === 'Completado' ? 'text-emerald-400' : 'text-red-400'}>{ex.status}</span></p>
                            {ex.durationMinutes !== undefined && <span className="text-xs text-slate-500 bg-slate-700 rounded px-1">{ex.durationMinutes} min</span>}
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => { setCurrentAttachments(ex.artifacts || []); setShowAttachmentModal(true); }} className="p-2 text-slate-400 hover:text-white bg-slate-700/50 rounded hover:bg-slate-700" title="Ver Adjuntos">
                            <Paperclip className="w-4 h-4" />
                        </button>
                        <button onClick={() => onNavigateToExecution(ex.scheduleId, ex.scheduledDate)} className="p-2 text-slate-400 hover:text-emerald-400 bg-slate-700/50 rounded hover:bg-slate-700" title="Editar Reporte">
                            <Edit3 className="w-4 h-4" />
                        </button>
                        <button onClick={() => generatePDF(ex)} className="p-2 text-slate-400 hover:text-blue-400 bg-slate-700/50 rounded hover:bg-slate-700" title="Descargar PDF">
                            <FileText className="w-4 h-4" />
                        </button>
                    </div>
                  </div>
                )
              })}
           </div>
        </div>
      )}
    </div>
  );
};

const AIChat = ({ user }: { user: User }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{ role: 'user'|'assistant'|'system', content: string }[]>([{ role: 'assistant', content: `Hola ${user.name}. Soy tu asistente SecOps.` }]);
  const [loading, setLoading] = useState(false);
  
  // Settings State
  const [config, setConfig] = useState<AIConfig>(Storage.getAIConfig());
  const [showSettings, setShowSettings] = useState(false);
  const [tempConfig, setTempConfig] = useState<AIConfig>(Storage.getAIConfig());

  const handleSend = async () => {
    if (!input.trim()) return;
    if (!config.apiKey && config.provider !== 'ollama') { 
        alert("Por favor configura la API Key en Ajustes."); 
        setShowSettings(true);
        return; 
    }
    
    const newMsg = { role: 'user' as const, content: input };
    setMessages(prev => [...prev, newMsg]);
    setInput('');
    setLoading(true);
    
    const response = await AI.sendMessageToAI(input, config, messages);
    setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    setLoading(false);
  };

  const saveConfig = () => {
      Storage.saveAIConfig(tempConfig);
      setConfig(tempConfig);
      setShowSettings(false);
      alert("Configuración de IA guardada correctamente.");
  };

  return (
    <div className="h-[calc(100vh-2rem)] flex flex-col bg-slate-800 rounded-xl border border-slate-700 overflow-hidden relative">
      <div className="p-4 border-b border-slate-700 bg-slate-900 flex justify-between items-center">
        <div className="flex items-center gap-2">
            <Bot className="w-6 h-6 text-emerald-400" />
            <div>
                <h2 className="text-lg font-bold text-white">Asistente IA</h2>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">{config.provider} • {config.model}</p>
            </div>
        </div>
        <button onClick={() => setShowSettings(!showSettings)} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors">
            <Settings className="w-5 h-5" />
        </button>
      </div>

      {showSettings && (
          <div className="absolute inset-0 bg-slate-900/95 z-20 p-6 animate-in fade-in flex flex-col justify-center items-center">
              <div className="w-full max-w-md bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-2xl">
                  <h3 className="text-xl font-bold text-white mb-4">Configuración de IA</h3>
                  
                  <div className="space-y-4">
                      <div>
                          <label className="text-xs text-slate-400 uppercase font-bold mb-1 block">Proveedor</label>
                          <div className="grid grid-cols-2 gap-2">
                              {(['cerebras', 'openai', 'gemini', 'ollama'] as AIProvider[]).map(p => (
                                  <button 
                                    key={p}
                                    onClick={() => setTempConfig({...tempConfig, provider: p})}
                                    className={`px-3 py-2 rounded text-sm capitalize border ${tempConfig.provider === p ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-900 border-slate-600 text-slate-400 hover:bg-slate-700'}`}
                                  >
                                      {p}
                                  </button>
                              ))}
                          </div>
                      </div>

                      <div>
                          <label className="text-xs text-slate-400 uppercase font-bold mb-1 block">API Key</label>
                          <div className="relative">
                              <Key className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                              <input 
                                type="password" 
                                className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 pl-10 text-white text-sm outline-none focus:border-emerald-500"
                                placeholder={tempConfig.provider === 'ollama' ? 'No requerida para local' : 'sk-...'}
                                value={tempConfig.apiKey}
                                onChange={e => setTempConfig({...tempConfig, apiKey: e.target.value})}
                              />
                          </div>
                      </div>

                      <div>
                          <label className="text-xs text-slate-400 uppercase font-bold mb-1 block">Modelo</label>
                          <input 
                            type="text" 
                            className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm outline-none focus:border-emerald-500"
                            placeholder="Ej: gpt-4o, qwen-..., gemini-pro"
                            value={tempConfig.model}
                            onChange={e => setTempConfig({...tempConfig, model: e.target.value})}
                          />
                      </div>

                      {tempConfig.provider === 'ollama' && (
                          <div>
                              <label className="text-xs text-slate-400 uppercase font-bold mb-1 block">Base URL</label>
                              <input 
                                type="text" 
                                className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm outline-none focus:border-emerald-500"
                                placeholder="http://localhost:11434"
                                value={tempConfig.baseUrl || ''}
                                onChange={e => setTempConfig({...tempConfig, baseUrl: e.target.value})}
                              />
                          </div>
                      )}
                  </div>

                  <div className="flex justify-end gap-3 mt-8">
                      <button onClick={() => setShowSettings(false)} className="px-4 py-2 text-slate-400 hover:text-white text-sm">Cancelar</button>
                      <button onClick={saveConfig} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-sm font-medium flex items-center">
                          <Save className="w-4 h-4 mr-2" /> Guardar
                      </button>
                  </div>
              </div>
          </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-lg p-3 text-sm ${m.role === 'user' ? 'bg-emerald-700 text-white' : 'bg-slate-700 text-slate-200'}`}>
                      {m.content}
                  </div>
              </div>
          ))}
          {loading && (
              <div className="flex justify-start">
                  <div className="bg-slate-700 rounded-lg p-3 text-sm text-slate-400 animate-pulse">
                      Escribiendo...
                  </div>
              </div>
          )}
      </div>
      <div className="p-4 bg-slate-900 border-t border-slate-700">
          <div className="flex gap-2">
              <input 
                className="flex-1 bg-slate-800 border border-slate-600 rounded-lg px-4 py-2 text-white outline-none focus:border-emerald-500 transition-colors" 
                placeholder="Haz una pregunta sobre seguridad o tus clientes..."
                value={input} 
                onChange={e => setInput(e.target.value)} 
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                disabled={loading}
              />
              <button onClick={handleSend} disabled={loading} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                  Enviar
              </button>
          </div>
      </div>
    </div>
  );
};

const SettingsManager = ({ currentUser }: { currentUser: User }) => {
  const [users, setUsers] = useState(Storage.getUsers());
  const [newUser, setNewUser] = useState({ name: '', username: '', email: '', role: 'SecOps', password: 'password123' });
  const [newPermissions, setNewPermissions] = useState<string[]>([]);
  const [emailConfig, setEmailConfig] = useState<EmailConfig>(Storage.getEmailConfig());
  const [passwordChange, setPasswordChange] = useState({ userId: '', newPass: '' });
  const hasPerm = (p: string) => currentUser.permissions.includes(p) || currentUser.role === 'Admin';

  const addUser = () => {
    if(!newUser.username || !newUser.name || !newUser.email) { alert("Todos los campos son requeridos."); return; }
    Storage.saveUser({ id: Storage.generateUUID(), username: newUser.username, name: newUser.name, email: newUser.email, role: newUser.role as any, password: newUser.password, permissions: newPermissions });
    setUsers(Storage.getUsers());
    setNewUser({ name: '', username: '', email: '', role: 'SecOps', password: 'password123' });
    setNewPermissions([]);
    alert("Usuario creado con éxito");
  };
  const handlePassChange = () => {
      const u = users.find(u => u.id === passwordChange.userId);
      if(u) { Storage.saveUser({ ...u, password: passwordChange.newPass }); alert("Contraseña actualizada"); setUsers(Storage.getUsers()); setPasswordChange({ userId: '', newPass: '' }); }
  }
  const togglePerm = (perm: string) => { if(newPermissions.includes(perm)) setNewPermissions(newPermissions.filter(p => p !== perm)); else setNewPermissions([...newPermissions, perm]); }
  const saveEmailSettings = () => { Storage.saveEmailConfig(emailConfig); alert("Plantilla de correo guardada."); };

  return (
    <div className="space-y-8">
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {hasPerm(PERMISSIONS.MANAGE_USERS) && (
            <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
                <h3 className="text-lg font-semibold text-white mb-4">Gestión del Equipo</h3>
                <div className="space-y-4 mb-6 p-4 bg-slate-900/50 rounded-lg">
                    <input className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-white text-sm w-full mb-2" placeholder="Nombre" value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} />
                    <input className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-white text-sm w-full mb-2" placeholder="Usuario" value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value})} />
                    <input className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-white text-sm w-full mb-2" placeholder="Email" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} />
                    <input className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-white text-sm w-full mb-2" placeholder="Password" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} />
                    <select className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-white text-sm w-full mb-2" value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value})}><option>SecOps</option><option>CISO</option><option>Admin</option><option>Viewer</option></select>
                    <div className="grid grid-cols-2 gap-1">{Object.values(PERMISSIONS).map(p => (<label key={p} className="flex items-center space-x-2 text-xs text-slate-300"><input type="checkbox" checked={newPermissions.includes(p)} onChange={() => togglePerm(p)} className="rounded bg-slate-700 border-slate-600 text-emerald-500" /><span>{p}</span></label>))}</div>
                    <button onClick={addUser} className="w-full px-3 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-500 text-sm font-medium mt-2">Agregar Usuario</button>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">{users.map(u => (<div key={u.id} className="flex justify-between items-center p-2 bg-slate-900/50 rounded border border-slate-700/50"><div><p className="text-sm font-medium text-white">{u.name} ({u.username})</p><p className="text-xs text-slate-500">{u.role}</p></div></div>))}</div>
            </div>
          )}
          <div className="space-y-6">
             <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
                 <h3 className="text-lg font-semibold text-white mb-4">Cambiar Contraseña</h3>
                 <select className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm mb-2" value={passwordChange.userId} onChange={e => setPasswordChange({...passwordChange, userId: e.target.value})}><option value="">Seleccionar...</option>{hasPerm(PERMISSIONS.MANAGE_USERS) ? users.map(u => <option key={u.id} value={u.id}>{u.name}</option>) : <option value={currentUser.id}>{currentUser.name}</option>}</select>
                 <input type="password" className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm mb-2" placeholder="Nueva contraseña" value={passwordChange.newPass} onChange={e => setPasswordChange({...passwordChange, newPass: e.target.value})} />
                 <button onClick={handlePassChange} className="px-4 py-2 bg-slate-700 text-white rounded text-sm hover:bg-slate-600">Actualizar</button>
             </div>
             <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
                 <h3 className="text-lg font-semibold text-white mb-4">Email Config</h3>
                 <input className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm mb-2" value={emailConfig.subjectTemplate} onChange={e => setEmailConfig({...emailConfig, subjectTemplate: e.target.value})} placeholder="Asunto"/>
                 <textarea className="w-full h-20 bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm mb-2" value={emailConfig.bodyTemplate} onChange={e => setEmailConfig({...emailConfig, bodyTemplate: e.target.value})} placeholder="Cuerpo"/>
                 <button onClick={saveEmailSettings} className="px-4 py-2 bg-emerald-600 text-white rounded text-sm">Guardar</button>
             </div>
          </div>
       </div>
    </div>
  );
}

const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [executionNavData, setExecutionNavData] = useState<{scheduleId: string, date: string} | null>(null);

  const handleLogin = (u: User) => {
    setUser(u);
    Storage.logAction(u.id, "Login exitoso", 'info');
  };

  const navigateToExecution = (scheduleId: string, date: string) => {
      setExecutionNavData({ scheduleId, date });
      setActiveTab('execution');
  };

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-emerald-500/30">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} isOpen={isSidebarOpen} toggleSidebar={() => setSidebarOpen(!isSidebarOpen)} user={user} onLogout={() => { Storage.logAction(user.id, "Logout", 'info'); setUser(null); }} />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="lg:hidden flex items-center justify-between p-4 bg-slate-900 border-b border-slate-800"><span className="font-bold text-white">SecOps Nexus</span><button onClick={() => setSidebarOpen(true)} className="text-slate-400"><Menu /></button></header>
        <div className="flex-1 overflow-auto p-4 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && <Dashboard />}
            {activeTab === 'clients' && <ClientManager />}
            {activeTab === 'activities' && <ActivityTemplateManager />}
            {activeTab === 'schedule' && <ScheduleManager onNavigateToExecution={navigateToExecution} />}
            {activeTab === 'execution' && <ExecutionManager currentUser={user} preSelected={executionNavData} />}
            {activeTab === 'reports' && <ReportsManager onNavigateToExecution={navigateToExecution} />}
            {activeTab === 'audit' && <AuditManager />}
            {activeTab === 'ai' && <AIChat user={user} />}
            {activeTab === 'settings' && <SettingsManager currentUser={user} />}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
