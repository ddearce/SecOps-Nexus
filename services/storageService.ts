
import { ActivityExecution, Client, ScheduledActivity, User, ReportTemplate, AuditLog, ActivityTemplate, EmailConfig, PERMISSIONS, AIConfig } from "../types";
import { ACTIVITY_TEMPLATES as DEFAULT_TEMPLATES } from "../constants";

const KEYS = {
  CLIENTS: 'secops_clients',
  SCHEDULES: 'secops_schedules',
  EXECUTIONS: 'secops_executions',
  USERS: 'secops_users',
  REPORT_TEMPLATES: 'secops_report_templates',
  CUSTOM_ACTIVITIES: 'secops_custom_activities',
  LOGS: 'secops_audit_logs',
  EMAIL_CONFIG: 'secops_email_config',
  AI_CONFIG: 'secops_ai_config'
};

// Helpers
const get = <T,>(key: string, fallback: T): T => {
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : fallback;
};

const set = <T,>(key: string, value: T) => {
  localStorage.setItem(key, JSON.stringify(value));
};

// Robust UUID generator that works in all contexts (http, local, https)
export const generateUUID = () => {
  // Timestamp based UUID for better collision avoidance in simple apps
  let d = new Date().getTime();
  let d2 = ((typeof performance !== 'undefined') && performance.now && (performance.now()*1000)) || 0;
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    let r = Math.random() * 16;
    if(d > 0){
        r = (d + r)%16 | 0;
        d = Math.floor(d/16);
    } else {
        r = (d2 + r)%16 | 0;
        d2 = Math.floor(d2/16);
    }
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
};

// Initialize default data
export const initializeData = () => {
  const users = get<User[]>(KEYS.USERS, []);
  
  // Check if admin exists, if not create default
  const adminExists = users.some(u => u.username === 'admin');
  
  if (!adminExists) {
    const defaultAdmin: User = { 
      id: 'u1', 
      username: 'admin',
      name: 'Super Admin', 
      role: 'Admin', 
      email: 'admin@secops.com',
      password: 'admin', // Default password
      permissions: Object.values(PERMISSIONS) // All permissions
    };
    
    const validUsers = users.filter(u => u.username);
    set(KEYS.USERS, [...validUsers, defaultAdmin]);
  }
};

// Activity Templates (Merges Hardcoded + Custom)
export const getActivityTemplates = (): ActivityTemplate[] => {
  const custom = get<ActivityTemplate[]>(KEYS.CUSTOM_ACTIVITIES, []);
  return [...DEFAULT_TEMPLATES, ...custom];
};

export const saveCustomTemplate = (template: ActivityTemplate) => {
  const custom = get<ActivityTemplate[]>(KEYS.CUSTOM_ACTIVITIES, []);
  const index = custom.findIndex(c => c.ID === template.ID);
  if (index >= 0) custom[index] = template;
  else custom.push(template);
  set(KEYS.CUSTOM_ACTIVITIES, custom);
  logAction('Sistema', `Plantilla de actividad guardada: ${template.Actividad}`, 'info');
};

// Clients
export const getClients = () => get<Client[]>(KEYS.CLIENTS, []);
export const saveClient = (client: Client) => {
  const clients = getClients();
  const index = clients.findIndex(c => c.id === client.id);
  if (index >= 0) clients[index] = client;
  else clients.push(client);
  set(KEYS.CLIENTS, clients);
  logAction('Sistema', `Cliente guardado: ${client.name}`, 'info');
};

// Users
export const getUsers = () => get<User[]>(KEYS.USERS, []);

export const saveUser = (user: User) => {
  const users = getUsers();
  const index = users.findIndex(u => u.id === user.id);
  if (index >= 0) {
    // Preserve password if not provided in update (unless handled in UI)
    users[index] = user;
  } else {
    users.push(user);
  }
  set(KEYS.USERS, users);
  logAction('Admin', `Usuario actualizado/creado: ${user.username}`, 'warning');
}

export const verifyCredentials = (username: string, password: string): User | null => {
  const users = getUsers();
  const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
  return user || null;
}

// Schedules
export const getSchedules = () => get<ScheduledActivity[]>(KEYS.SCHEDULES, []);
export const saveSchedule = (schedule: ScheduledActivity) => {
  const schedules = getSchedules();
  const index = schedules.findIndex(s => s.id === schedule.id);
  if (index >= 0) schedules[index] = schedule;
  else schedules.push(schedule);
  set(KEYS.SCHEDULES, schedules);
  logAction('Sistema', `Agenda actualizada para ID ${schedule.id}`, 'info');
};

export const deleteSchedule = (id: string) => {
    const schedules = getSchedules().filter(s => s.id !== id);
    set(KEYS.SCHEDULES, schedules);
    // Use try-catch for logAction just in case, though generateUUID fixes the root cause
    try {
        logAction('Sistema', `Agenda eliminada ID ${id}`, 'warning');
    } catch (e) {
        console.error("Error logging deletion", e);
    }
};

// Executions
export const getExecutions = () => get<ActivityExecution[]>(KEYS.EXECUTIONS, []);
export const getExecutionsForSchedule = (scheduleId: string) => {
  const all = getExecutions();
  return all.filter(e => e.scheduleId === scheduleId);
};

export const saveExecution = (execution: ActivityExecution) => {
  const list = getExecutions();
  const index = list.findIndex(e => e.id === execution.id);
  if (index >= 0) list[index] = execution;
  else list.push(execution);
  set(KEYS.EXECUTIONS, list);
  logAction(execution.executedByUserId, `Actividad ejecutada/editada: ${execution.templateId}`, 'info');
};

// Logs
export const getLogs = () => get<AuditLog[]>(KEYS.LOGS, []);
export const logAction = (userId: string, action: string, severity: 'info' | 'warning' | 'error' = 'info', details?: string) => {
  const logs = getLogs();
  const users = getUsers();
  const user = users.find(u => u.id === userId || u.username === userId);

  logs.unshift({
    id: generateUUID(), // Use robust generator
    timestamp: new Date().toISOString(),
    userId: userId,
    userRole: user ? user.role : 'System/Unknown',
    action,
    details: details || action,
    severity
  });
  set(KEYS.LOGS, logs.slice(0, 1000)); // Keep last 1000
};

// Report Templates
export const getReportTemplates = () => get<ReportTemplate[]>(KEYS.REPORT_TEMPLATES, []);
export const saveReportTemplate = (config: ReportTemplate) => {
    const configs = getReportTemplates();
    const idx = configs.findIndex(c => c.id === config.id);
    if(idx >= 0) configs[idx] = config;
    else configs.push(config);
    set(KEYS.REPORT_TEMPLATES, configs);
}

// Email Config
export const getEmailConfig = (): EmailConfig => get<EmailConfig>(KEYS.EMAIL_CONFIG, {
  subjectTemplate: "Recordatorio SecOps: {ACTIVIDAD} para {CLIENTE}",
  bodyTemplate: "Hola {RESPONSABLE},\n\nRecuerda que tienes pendiente la actividad: {ACTIVIDAD}.\nCliente: {CLIENTE}\nFecha Límite: {FECHA}\n\nSaludos,\nSecOps Nexus"
});

export const saveEmailConfig = (config: EmailConfig) => {
  set(KEYS.EMAIL_CONFIG, config);
  logAction('Admin', 'Configuración de correo actualizada', 'warning');
};

// AI Config
export const getAIConfig = (): AIConfig => get<AIConfig>(KEYS.AI_CONFIG, {
  provider: 'cerebras',
  apiKey: '',
  model: 'qwen-3-235b-a22b-instruct-2507',
  baseUrl: ''
});

export const saveAIConfig = (config: AIConfig) => {
  set(KEYS.AI_CONFIG, config);
  logAction('Sistema', 'Configuración de IA actualizada', 'info');
};

initializeData();
