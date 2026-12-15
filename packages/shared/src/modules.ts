/**
 * Product modules shown in the sub-account sidebar. `step` is the roadmap step that builds it;
 * `ready: false` modules render a placeholder page until that step lands.
 */
export interface AppModule {
  key: string;
  label: string;
  /** lucide-react icon name */
  icon: string;
  step: number;
  ready: boolean;
}

export const LOCATION_MODULES: AppModule[] = [
  { key: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard', step: 1, ready: true },
  { key: 'conversations', label: 'Conversations', icon: 'MessagesSquare', step: 4, ready: false },
  { key: 'contacts', label: 'Contacts', icon: 'Users', step: 2, ready: false },
  { key: 'opportunities', label: 'Opportunities', icon: 'KanbanSquare', step: 3, ready: false },
  { key: 'calendars', label: 'Calendars', icon: 'CalendarDays', step: 5, ready: false },
  { key: 'sites', label: 'Sites & Funnels', icon: 'Globe', step: 6, ready: false },
  { key: 'forms', label: 'Forms & Surveys', icon: 'ClipboardList', step: 7, ready: false },
  { key: 'automation', label: 'Automation', icon: 'Workflow', step: 8, ready: false },
  { key: 'marketing', label: 'Marketing', icon: 'Megaphone', step: 9, ready: false },
  { key: 'payments', label: 'Payments', icon: 'CreditCard', step: 10, ready: false },
  { key: 'reputation', label: 'Reputation', icon: 'Star', step: 11, ready: false },
  { key: 'reporting', label: 'Reporting', icon: 'BarChart3', step: 12, ready: false },
  { key: 'ai', label: 'AI Assistants', icon: 'Bot', step: 13, ready: false },
  { key: 'settings', label: 'Settings', icon: 'Settings', step: 1, ready: true },
];
