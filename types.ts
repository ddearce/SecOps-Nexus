
export interface ActivityTemplate {
  ID: string;
  Actividad: string;
  "Control CIS": string;
  Dominio: string;
  "Descripción de la Actividad": string;
  Frecuencia: string;
  "Tipo de Entregable": string;
  Ejecutor: string;
  isCustom?: boolean; // To identify user-created templates
  iconName?: string; // Name of the Lucide icon
}

export interface Client {
  id: string;
  name: string;
  industry: string;
  contactEmail: string;
  logoUrl?: string; // URL for client logo
  createdAt: string;
}

export interface User {
  id: string;
  username: string; // Changed from just name to username for login
  name: string;     // Display name
  role: 'Admin' | 'SecOps' | 'CISO' | 'Viewer';
  email: string;
  password?: string; // In a real app this is hashed. LocalStorage demo uses plain text.
  permissions: string[]; // List of permission codes
}

// Permission Constants
export const PERMISSIONS = {
  MANAGE_USERS: 'users.manage',
  MANAGE_CLIENTS: 'clients.manage',
  MANAGE_TEMPLATES: 'templates.manage',
  MANAGE_SCHEDULE: 'schedule.manage',
  EXECUTE_ACTIVITIES: 'activities.execute',
  VIEW_REPORTS: 'reports.view',
  CONFIGURE_SYSTEM: 'system.configure',
  AI_ACCESS: 'ai.access',
  VIEW_AUDIT: 'audit.view'
};

// Defines how an activity is scheduled for a specific client
export interface ScheduledActivity {
  id: string;
  clientId: string;
  templateId: string;
  customFrequency: string; // Can override template frequency
  assignedUserId: string;
  startDate: string; // The original start date
}

// Defines the record of a completed activity
export interface ActivityExecution {
  id: string;
  scheduleId: string;
  clientId: string;
  templateId: string;
  executedByUserId: string;
  executionDate: string; // Date executed (usually end time)
  scheduledDate: string; // The date it was SUPPOSED to happen
  startTime?: string; // ISO String
  endTime?: string; // ISO String
  durationMinutes?: number;
  status: 'Completado' | 'Pendiente' | 'En Progreso' | 'Fallido';
  findings: string; // The content filled by the user
  artifacts?: string[]; // Mock file names
  notes: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userRole?: string; // Snapshot of role
  action: string;
  details: string;
  severity?: 'info' | 'warning' | 'error';
}

export interface ReportTemplate {
  id: string;
  name: string;
  logoUrl: string;
  headerColor: string;
  headerTitle: string;
  footerText: string;
  showBorder: boolean;
}

export interface EmailConfig {
  subjectTemplate: string;
  bodyTemplate: string;
}

export type AIProvider = 'cerebras' | 'openai' | 'gemini' | 'ollama';

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  model: string;
  baseUrl?: string; // For Ollama or custom proxies
}
