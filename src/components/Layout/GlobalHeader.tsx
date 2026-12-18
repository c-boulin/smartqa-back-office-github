import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutGrid,
  FolderOpen,
  FileText,
  Settings,
  BookOpen,
  Bot,
  Hexagon,
  User,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { PERMISSIONS } from '../../utils/permissions';
import ThemeToggle from '../UI/ThemeToggle';
import NotificationsBell from './NotificationsBell';
import { getRoleDisplayLabel } from './SidebarUserCard';

/**
 * Maps each top-nav root to the set of route prefixes that belong to it.
 * Each entry is an independent navigation root — no sharing between roots.
 */
const SECTION_PREFIXES: Record<string, string[]> = {
  '/overview':       ['/overview'],
  '/projects':       ['/projects', '/dashboard', '/test-cases', '/test-runs', '/test-plans', '/reports', '/shared-steps', '/test-runs-overview', '/automated-execution'],
  '/templates':      ['/templates'],
  '/settings':       ['/settings'],
  '/documentation':  ['/documentation'],
  '/ai-execute':     ['/ai-execute'],
};

function getSectionRoot(pathname: string, isTemplateMode: boolean): string {
  // Template mode overrides normal path matching for /test-cases and /shared-steps
  if (isTemplateMode && (pathname === '/test-cases' || pathname === '/shared-steps')) {
    return '/templates';
  }
  for (const [root, prefixes] of Object.entries(SECTION_PREFIXES)) {
    if (prefixes.some(p => pathname === p || pathname.startsWith(p + '/'))) {
      return root;
    }
  }
  return '';
}

const GlobalHeader: React.FC = () => {
  const { state, logout } = useAuth();
  const { state: appState } = useApp();
  const { hasAnyPermission } = usePermissions();
  const navigate = useNavigate();
  const location = useLocation();

  const activeRoot = getSectionRoot(location.pathname, appState.isTemplateMode);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { path: '/overview',       icon: LayoutGrid, label: 'Overview',      permissions: [] },
    { path: '/projects',       icon: FolderOpen, label: 'Projects',      permissions: [] },
    { path: '/templates',      icon: FileText,   label: 'Templates',     permissions: [PERMISSIONS.TEST_PLAN.READ] },
    { path: '/ai-execute',     icon: Bot,        label: 'AI Runner',     permissions: [] },
    { path: '/settings',       icon: Settings,   label: 'Settings',      permissions: [PERMISSIONS.ADMIN_PANEL.READ] },
    { path: '/documentation',  icon: BookOpen,   label: 'Documentation', permissions: [] },
  ];

  const visibleNavItems = navItems.filter(
    (item) => item.permissions.length === 0 || hasAnyPermission(item.permissions)
  );

  return (
    <header className="sticky top-0 z-40 w-full bg-gradient-to-r from-slate-200 via-purple-100 to-slate-200 dark:from-slate-900 dark:via-purple-900 dark:to-slate-900 border-b border-purple-300/30 dark:border-purple-500/20 shadow-2xl">
      <div className="flex items-center justify-between h-14 px-6">
        {/* Left: Logo */}
        <Link
          to="/projects"
          className="flex items-center space-x-3 hover:opacity-80 transition-opacity shrink-0 group"
        >
          <div className="relative">
            <Hexagon className="w-8 h-8 text-cyan-600 dark:text-cyan-400 fill-cyan-600/20 dark:fill-cyan-400/20 group-hover:text-cyan-500 dark:group-hover:text-cyan-300 transition-colors" />
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-600 to-purple-600 dark:from-cyan-400 dark:to-purple-500 opacity-20 rounded-lg blur-sm group-hover:opacity-30 transition-opacity"></div>
          </div>
          <span className="text-xl font-bold bg-gradient-to-r from-cyan-600 to-purple-600 dark:from-cyan-400 dark:to-purple-400 bg-clip-text text-transparent group-hover:from-cyan-500 group-hover:to-purple-500 dark:group-hover:from-cyan-300 dark:group-hover:to-purple-300 transition-all">
            SMARTQA
          </span>
        </Link>

        {/* Center: Navigation */}
        <nav className="flex items-center h-full">
          {visibleNavItems.map((item) => {
            const active = activeRoot === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                title={item.path === '/ai-execute' ? 'Run a browser test from a prompt' : undefined}
                data-mipqa={item.path === '/ai-execute' ? 'ai-agent-execute-link' : undefined}
                className={`relative flex items-center gap-2 px-4 h-14 text-sm font-medium transition-colors duration-150 ${
                  active
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-purple-200 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
                {active && (
                  <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-t-full bg-slate-900 dark:bg-white/90" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center space-x-4 shrink-0">
          <ThemeToggle />
          <NotificationsBell />

          <div className="flex items-center space-x-2 pl-3 border-l border-purple-300/30 dark:border-white/10">
            <div className="w-8 h-8 bg-gradient-to-r from-cyan-600 to-purple-600 dark:from-cyan-400 dark:to-purple-500 rounded-full flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col items-start">
              <span className="text-sm font-medium text-slate-900 dark:text-white max-w-[140px] truncate">
                {state.user?.name || 'User'}
              </span>
              {state.user?.role?.name && (
                <span
                  className="text-[10px] font-medium leading-tight px-1.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: (() => {
                      const r = (state.user.role.slug ?? state.user.role.name ?? '').toLowerCase();
                      if (r.includes('superadmin') || r.includes('super_admin') || r.includes('super admin')) return '#47246E';
                      if (r.includes('admin')) return '#47246E';
                      if (r.includes('project manager') || r.includes('projectmanager') || r.includes('project_manager') || r.includes('manager')) return '#24446E';
                      if (r.includes('guest')) return '#655B7C';
                      return '#24446E';
                    })(),
                    color: 'rgba(255,255,255,0.7)',
                  }}
                >
                  {getRoleDisplayLabel(state.user.role.slug, state.user.role.name)}
                </span>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-500 dark:text-gray-300 hover:text-red-500 dark:hover:text-red-400 transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default GlobalHeader;
