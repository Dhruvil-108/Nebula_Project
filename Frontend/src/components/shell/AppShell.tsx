import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { QuickJumpModal } from './QuickJumpModal';

// Map routes to human-readable page titles
const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/dashboard/crm': 'CRM',
  '/dashboard/crm/leads': 'CRM · Leads',
  '/dashboard/crm/pipeline': 'CRM · Pipeline',
  '/dashboard/crm/contacts': 'CRM · Contacts',
  '/dashboard/crm/companies': 'CRM · Companies',
  '/dashboard/crm/deals': 'CRM · Deals',
  '/dashboard/crm/quotes': 'CRM · Quotes & Invoices',
  '/dashboard/crm/workflows': 'CRM · Workflows & Engine',
  '/dashboard/crm/sequences': 'CRM · Sequences & Templates',
  '/dashboard/crm/tickets': 'CRM · Support Tickets & SLA',
  '/dashboard/crm/settings': 'CRM · Settings',
  '/dashboard/hrms': 'HRMS',
  '/dashboard/hrms/employees': 'HRMS · Employees',
  '/dashboard/hrms/org-chart': 'HRMS · Org Chart',
  '/dashboard/hrms/attendance': 'HRMS · Attendance',
  '/dashboard/hrms/leave': 'HRMS · Leave',
  '/dashboard/hrms/payroll': 'HRMS · Payroll & Compensation',
  '/dashboard/hrms/performance': 'HRMS · Performance & AI Copilot',
  '/dashboard/hrms/lifecycle': 'HRMS · Lifecycle & Helpdesk',
  '/dashboard/hrms/talent-planning': 'HRMS · Talent & Workforce Planning',
  '/dashboard/hrms/departments': 'HRMS · Departments',
  '/dashboard/hrms/holidays': 'HRMS · Holidays',
  '/dashboard/hrms/documents': 'HRMS · Documents',
  '/dashboard/admin-panel': 'Admin Panel',
  '/dashboard/recruitment': 'Recruitment',
  '/dashboard/expenses': 'Expenses',
  '/dashboard/inventory': 'Inventory',
  '/dashboard/inventory/assets': 'Inventory · Equipment & Assets',
  '/dashboard/inventory/ai': 'Inventory · AI Copilot & Radar',
  '/dashboard/inventory/analytics': 'Inventory · Analytics & Reports',
  '/dashboard/analytics': 'Analytics',
  '/dashboard/settings': 'Settings',
  '/dashboard/org': 'Organization',
  '/dashboard/profile': 'My Profile',
};

export const AppShell: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const location = useLocation();

  // Auto-collapse on tablet breakpoint
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setCollapsed(false); // Don't collapse on mobile — use drawer instead
      } else if (window.innerWidth < 1024) {
        setCollapsed(true); // Icon-only on tablet
      } else {
        setCollapsed(false); // Full on desktop
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Global Ctrl+K / Cmd+K listener to open Quick Jump command palette anywhere
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const pageTitle = PAGE_TITLES[location.pathname] || 'Dashboard';

  return (
    <div className="authenticated-shell flex h-screen overflow-hidden" style={{ backgroundColor: 'var(--pl-canvas)' }}>
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        onOpenQuickJump={() => setQuickJumpOpen(true)}
      />

      {/* ── Main content area ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar
          mobileOpen={mobileOpen}
          onMobileToggle={() => setMobileOpen((o) => !o)}
          pageTitle={pageTitle}
          onOpenQuickJump={() => setQuickJumpOpen(true)}
        />

        <main
          id="main-content"
          role="main"
          className="flex-1 overflow-y-auto"
          style={{ backgroundColor: 'var(--pl-canvas)' }}
        >
          <Outlet />
        </main>
      </div>

      {/* ── Command Palette / Quick Jump Modal ── */}
      <QuickJumpModal
        isOpen={quickJumpOpen}
        onClose={() => setQuickJumpOpen(false)}
      />
    </div>
  );
};
