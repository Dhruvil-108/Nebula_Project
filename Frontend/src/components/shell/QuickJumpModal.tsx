import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  LayoutDashboard,
  TrendingUp,
  Receipt,
  Package,
  Users,
  UserCheck,
  BarChart3,
  UserPlus,
  ShieldCheck,
  User,
  ArrowRight,
  Briefcase,
  Calendar,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useModuleAccess } from '../../hooks/useModuleAccess';

interface QuickJumpItem {
  id: string;
  title: string;
  subtitle: string;
  path: string;
  category: string;
  icon: React.ReactNode;
  keywords: string[];
  requiredModule?: 'crm' | 'expenses' | 'inventory' | 'recruitment' | 'hrms' | 'analytics';
  allowedRoles?: string[];
}

interface QuickJumpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickJumpModal: React.FC<QuickJumpModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { checkAccess } = useModuleAccess();

  const allItems: QuickJumpItem[] = [
    // ── Unified Analytics ──
    {
      id: 'analytics-hub',
      title: 'Unified Analytics Hub',
      subtitle: 'Executive intelligence, KPIs & cross-module BI charts',
      path: '/dashboard/analytics',
      category: 'Analytics & BI',
      icon: <BarChart3 className="w-4 h-4 text-[#f0512f]" />,
      keywords: ['analytics', 'bi', 'metrics', 'kpi', 'reports', 'charts', 'executive', 'overview'],
      requiredModule: 'analytics',
    },
    {
      id: 'main-dashboard',
      title: 'Operational Dashboard',
      subtitle: 'Real-time multi-tenant overview & module launchpad',
      path: '/dashboard',
      category: 'Core',
      icon: <LayoutDashboard className="w-4 h-4 text-orange-500" />,
      keywords: ['dashboard', 'home', 'overview', 'summary'],
    },

    // ── CRM & Sales ──
    {
      id: 'crm-leads',
      title: 'CRM · Leads & Prospects',
      subtitle: 'Capture, score and qualify commercial leads',
      path: '/dashboard/crm/leads',
      category: 'CRM & Sales',
      icon: <TrendingUp className="w-4 h-4 text-blue-500" />,
      keywords: ['crm', 'leads', 'prospects', 'sales', 'customers'],
      requiredModule: 'crm',
    },
    {
      id: 'crm-pipeline',
      title: 'CRM · Deals Pipeline',
      subtitle: 'Visual Kanban opportunity stage progression',
      path: '/dashboard/crm/pipeline',
      category: 'CRM & Sales',
      icon: <Layers className="w-4 h-4 text-blue-500" />,
      keywords: ['deals', 'pipeline', 'kanban', 'opportunities', 'crm'],
      requiredModule: 'crm',
    },
    {
      id: 'crm-quotes',
      title: 'CRM · Quotes & Invoices',
      subtitle: 'Commercial price quotes, billing & invoice collection',
      path: '/dashboard/crm/quotes',
      category: 'CRM & Sales',
      icon: <Receipt className="w-4 h-4 text-blue-500" />,
      keywords: ['quotes', 'invoices', 'billing', 'revenue', 'crm'],
      requiredModule: 'crm',
    },

    // ── Recruitment ATS ──
    {
      id: 'recruitment-jobs',
      title: 'Recruitment · Job Openings',
      subtitle: 'Active talent requisitions & job postings',
      path: '/dashboard/recruitment/jobs',
      category: 'Recruitment ATS',
      icon: <Briefcase className="w-4 h-4 text-purple-500" />,
      keywords: ['recruitment', 'jobs', 'ats', 'openings', 'hiring'],
      requiredModule: 'recruitment',
    },
    {
      id: 'recruitment-candidates',
      title: 'Recruitment · Candidates Pipeline',
      subtitle: 'Applicant screening, resumes & candidate velocity',
      path: '/dashboard/recruitment/candidates',
      category: 'Recruitment ATS',
      icon: <Users className="w-4 h-4 text-purple-500" />,
      keywords: ['candidates', 'applicants', 'ats', 'resumes', 'screening'],
      requiredModule: 'recruitment',
    },
    {
      id: 'recruitment-offers',
      title: 'Recruitment · Job Offers & Hires',
      subtitle: 'Offer letter creation, acceptance & hire conversions',
      path: '/dashboard/recruitment/offers',
      category: 'Recruitment ATS',
      icon: <UserCheck className="w-4 h-4 text-purple-500" />,
      keywords: ['offers', 'hire', 'onboarding', 'recruitment', 'ats'],
      requiredModule: 'recruitment',
    },

    // ── Expenses & Spend ──
    {
      id: 'expenses-my',
      title: 'Expenses · My Claims',
      subtitle: 'Submit expense claims with AI receipt OCR',
      path: '/dashboard/expenses/my-claims',
      category: 'Expense Management',
      icon: <Receipt className="w-4 h-4 text-emerald-500" />,
      keywords: ['expenses', 'claims', 'receipts', 'spend', 'reimbursement'],
      requiredModule: 'expenses',
    },
    {
      id: 'expenses-travel',
      title: 'Expenses · Travel Requests',
      subtitle: 'Corporate itineraries, flight & hotel pre-approvals',
      path: '/dashboard/expenses/travel-requests',
      category: 'Expense Management',
      icon: <Calendar className="w-4 h-4 text-emerald-500" />,
      keywords: ['travel', 'trips', 'flights', 'hotels', 'requests'],
      requiredModule: 'expenses',
    },
    {
      id: 'expenses-budgets',
      title: 'Expenses · Budgets & Limits',
      subtitle: 'Departmental budget allocations and spend tracking',
      path: '/dashboard/expenses/budgets',
      category: 'Expense Management',
      icon: <BarChart3 className="w-4 h-4 text-emerald-500" />,
      keywords: ['budgets', 'limits', 'departments', 'spend', 'allocations'],
      requiredModule: 'expenses',
    },

    // ── Inventory & SCM ──
    {
      id: 'inventory-items',
      title: 'Inventory · Items & Catalog',
      subtitle: 'SKU repository, valuations & safety stock levels',
      path: '/dashboard/inventory/items',
      category: 'Inventory & SCM',
      icon: <Package className="w-4 h-4 text-amber-500" />,
      keywords: ['inventory', 'items', 'skus', 'products', 'stock', 'scm'],
      requiredModule: 'inventory',
    },
    {
      id: 'inventory-transactions',
      title: 'Inventory · Stock Ledger',
      subtitle: 'Double-entry stock movements, audits & transfers',
      path: '/dashboard/inventory/transactions',
      category: 'Inventory & SCM',
      icon: <Layers className="w-4 h-4 text-amber-500" />,
      keywords: ['ledger', 'transactions', 'movements', 'audit', 'stock'],
      requiredModule: 'inventory',
    },
    {
      id: 'inventory-suppliers',
      title: 'Inventory · Suppliers & Procurement',
      subtitle: 'Vendor directories, OTIF ratings & purchase orders',
      path: '/dashboard/inventory/suppliers',
      category: 'Inventory & SCM',
      icon: <Users className="w-4 h-4 text-amber-500" />,
      keywords: ['suppliers', 'vendors', 'purchase orders', 'otif', 'scm'],
      requiredModule: 'inventory',
    },

    // ── HRMS & Workforce ──
    {
      id: 'hrms-employees',
      title: 'HRMS · Employees Directory',
      subtitle: 'Staff profiles, statutory IDs, banking & emergency details',
      path: '/dashboard/hrms/employees',
      category: 'HRMS & Workforce',
      icon: <Users className="w-4 h-4 text-teal-500" />,
      keywords: ['hrms', 'employees', 'directory', 'staff', 'team', 'profiles'],
      requiredModule: 'hrms',
    },
    {
      id: 'hrms-attendance',
      title: 'HRMS · Attendance & Shifts',
      subtitle: 'Daily check-in logs, biometric clocking & shift rosters',
      path: '/dashboard/hrms/attendance',
      category: 'HRMS & Workforce',
      icon: <Calendar className="w-4 h-4 text-teal-500" />,
      keywords: ['attendance', 'clock in', 'shifts', 'roster', 'work hours'],
      requiredModule: 'hrms',
    },
    {
      id: 'hrms-leaves',
      title: 'HRMS · Leaves & Time Off',
      subtitle: 'Paid time-off requests, balances & holiday calendars',
      path: '/dashboard/hrms/leaves',
      category: 'HRMS & Workforce',
      icon: <UserCheck className="w-4 h-4 text-teal-500" />,
      keywords: ['leaves', 'vacation', 'time off', 'sick leave', 'holidays'],
      requiredModule: 'hrms',
    },
    {
      id: 'hrms-payroll',
      title: 'HRMS · Payroll & Compensation',
      subtitle: 'Salary structuring, payslips, deductions & disbursements',
      path: '/dashboard/hrms/payroll',
      category: 'HRMS & Workforce',
      icon: <Receipt className="w-4 h-4 text-teal-500" />,
      keywords: ['payroll', 'salary', 'payslips', 'wages', 'compensation'],
      requiredModule: 'hrms',
    },

    // ── Platform & Admin ──
    {
      id: 'admin-panel',
      title: 'Platform · Admin Panel',
      subtitle: 'System metrics, multi-tenant overview & module subscriptions',
      path: '/dashboard/admin-panel',
      category: 'Platform & Admin',
      icon: <ShieldCheck className="w-4 h-4 text-[#f0512f]" />,
      keywords: ['admin', 'panel', 'system', 'tenants', 'platform'],
      allowedRoles: ['super_admin', 'admin'],
    },
    {
      id: 'admin-accounts',
      title: 'Platform · Create Account',
      subtitle: 'Provision new workspace users and assign RBAC roles',
      path: '/dashboard/accounts',
      category: 'Platform & Admin',
      icon: <UserPlus className="w-4 h-4 text-[#f0512f]" />,
      keywords: ['create account', 'user', 'provision', 'rbac', 'add user'],
      allowedRoles: ['super_admin', 'admin', 'hr'],
    },
    {
      id: 'admin-permissions',
      title: 'Platform · Permissions Matrix',
      subtitle: 'Granular role-action matrix configuration across modules',
      path: '/dashboard/permissions',
      category: 'Platform & Admin',
      icon: <ShieldCheck className="w-4 h-4 text-[#f0512f]" />,
      keywords: ['permissions', 'matrix', 'rbac', 'security', 'access control'],
      allowedRoles: ['super_admin'],
    },

    // ── User Profile ──
    {
      id: 'user-profile',
      title: 'My Profile & Statutory Details',
      subtitle: 'Personal information, tax IDs, banking & career timeline',
      path: '/dashboard/profile',
      category: 'User Account',
      icon: <User className="w-4 h-4 text-slate-600" />,
      keywords: ['profile', 'account', 'me', 'personal', 'pan', 'aadhaar', 'bank'],
    },
  ];

  // Filter items based on access permissions and search query
  const filteredItems = allItems.filter((item) => {
    // 1. Module access check
    if (item.requiredModule && !checkAccess(item.requiredModule)) {
      return false;
    }
    // 2. Role check
    if (item.allowedRoles && user && !item.allowedRoles.includes(user.role)) {
      return false;
    }
    // 3. Search query match
    if (!query.trim()) return true;
    const q = query.toLowerCase().trim();
    const titleMatch = item.title.toLowerCase().includes(q);
    const subtitleMatch = item.subtitle.toLowerCase().includes(q);
    const categoryMatch = item.category.toLowerCase().includes(q);
    const keywordMatch = item.keywords.some((k) => k.toLowerCase().includes(q));
    return titleMatch || subtitleMatch || categoryMatch || keywordMatch;
  });

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Keyboard navigation & Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Global shortcut: Ctrl+K or Cmd+K toggles Quick Jump
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          // Trigger open via custom event or external trigger
        }
        return;
      }

      if (!isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1 < filteredItems.length ? prev + 1 : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : filteredItems.length - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = filteredItems[selectedIndex];
        if (selected) {
          handleSelect(selected.path);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredItems, selectedIndex]);

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
      const activeElement = listRef.current.children[selectedIndex] as HTMLElement;
      if (activeElement) {
        activeElement.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  const handleSelect = (path: string) => {
    onClose();
    navigate(path);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(6px)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: -10 }}
          transition={{ duration: 0.15 }}
          className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Search Header */}
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 bg-slate-50/50">
            <Search className="w-5 h-5 text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              placeholder="Quick jump to any module, page or report... (type to search)"
              className="flex-1 bg-transparent border-none outline-none text-slate-800 placeholder-slate-400 text-sm font-medium"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <kbd className="hidden sm:inline-flex px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-white border border-slate-200 rounded text-slate-500 shadow-2xs">
              ESC
            </kbd>
          </div>

          {/* Results List */}
          <div
            ref={listRef}
            className="max-h-[380px] overflow-y-auto p-2 divide-y divide-slate-50 text-slate-700"
          >
            {filteredItems.length > 0 ? (
              filteredItems.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.path)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-orange-50/80 border border-orange-200/80 shadow-2xs'
                        : 'hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-white shadow-xs' : 'bg-slate-100/80'
                        }`}
                      >
                        {item.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-bold truncate ${
                              isSelected ? 'text-slate-900' : 'text-slate-800'
                            }`}
                          >
                            {item.title}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-slate-100 text-slate-500 shrink-0 border border-slate-200/60">
                            {item.category}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pl-3 shrink-0">
                      {isSelected && (
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-[#f0512f]">
                          <span>Jump</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <Search className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs font-medium text-slate-500">
                  No matching destination found for "{query}"
                </p>
                <p className="text-[11px] text-slate-400">
                  Try searching for "Analytics", "Candidates", "Invoices", "Employees", or "Stock"
                </p>
              </div>
            )}
          </div>

          {/* Footer Shortcuts */}
          <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-[11px] text-slate-400">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[9px] font-mono text-slate-500">
                  ↑
                </kbd>
                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[9px] font-mono text-slate-500">
                  ↓
                </kbd>
                <span>Navigate</span>
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[9px] font-mono text-slate-500">
                  ↵
                </kbd>
                <span>Select</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400">
              <Sparkles className="w-3 h-3 text-[#f0512f]" />
              <span>Nebula Quick Navigator</span>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
