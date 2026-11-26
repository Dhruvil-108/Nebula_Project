import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider, QueryCache } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider, useAuth } from './contexts/AuthContext';
import { isModuleEnabledForOrg, useModuleAccess } from './hooks/useModuleAccess';
import type { Role } from './types/user';
import type { PermissionModule } from './types/permissions';
import { AppShell } from './components/shell/AppShell';

// Pages
import { LandingPage } from './pages/LandingPage';
import { SignUpPage } from './pages/SignUpPage';
import { SignInPage } from './pages/SignInPage';
import DashboardPage from './pages/DashboardPage';
import CrmPage from './pages/CrmPage';
import { LeadsPage } from './pages/crm/LeadsPage';
import { PipelinePage } from './pages/crm/PipelinePage';
import { ContactsPage } from './pages/crm/ContactsPage';
import { CompaniesPage } from './pages/crm/CompaniesPage';
import { DealsPage } from './pages/crm/DealsPage';
import { QuotesPage } from './pages/crm/QuotesPage';
import { Account360Page } from './pages/crm/Account360Page';
import { WorkflowsPage } from './pages/crm/WorkflowsPage';
import { SequencesPage } from './pages/crm/SequencesPage';
import { TicketsPage } from './pages/crm/TicketsPage';
import { CrmSettingsPage } from './pages/crm/CrmSettingsPage';
import { CrmAnalyticsPage } from './pages/crm/CrmAnalyticsPage';
import HrmsPage from './pages/modules/HrmsPage';
import { EmployeesPage } from './pages/hrms/EmployeesPage';
import AttendancePage from './pages/hrms/AttendancePage';
import LeavePage from './pages/hrms/LeavePage';
import DepartmentsPage from './pages/hrms/DepartmentsPage';
import HolidaysPage from './pages/hrms/HolidaysPage';
import DocumentsPage from './pages/hrms/DocumentsPage';
import OrgChartPage from './pages/hrms/OrgChartPage';
import PayrollPage from './pages/hrms/PayrollPage';
import { PerformancePage } from './pages/hrms/PerformancePage';
import { LifecyclePage } from './pages/hrms/LifecyclePage';
import { TalentPlanningPage } from './pages/hrms/TalentPlanningPage';
import HrSettingsPage from './pages/hrms/settings/HrSettingsPage';
import { RecruitmentDashboardPage } from './pages/recruitment/RecruitmentDashboardPage';
import { JobsPage } from './pages/recruitment/JobsPage';
import { PipelinePage as RecruitmentPipelinePage } from './pages/recruitment/PipelinePage';
import { CandidatesPage } from './pages/recruitment/CandidatesPage';
import { InterviewsPage } from './pages/recruitment/InterviewsPage';
import { OffersPage } from './pages/recruitment/OffersPage';
import { RequisitionsPage } from './pages/recruitment/RequisitionsPage';
import { RecruitmentSettingsPage } from './pages/recruitment/RecruitmentSettingsPage';
import { TalentPoolsPage } from './pages/recruitment/TalentPoolsPage';
import { ReferralsPage } from './pages/recruitment/ReferralsPage';
import { RecruitmentAnalyticsPage } from './pages/recruitment/RecruitmentAnalyticsPage';
import { EeoCompliancePage } from './pages/recruitment/EeoCompliancePage';
import { CareersPortalPage } from './pages/public/CareersPortalPage';
import { PublicJobDetailsPage } from './pages/public/PublicJobDetailsPage';
import { CandidateOfferSigningPage } from './pages/public/CandidateOfferSigningPage';
import { ExpensesOverviewPage } from './pages/expenses/ExpensesOverviewPage';
import { MyExpensesPage } from './pages/expenses/MyExpensesPage';
import { ExpenseApprovalsPage } from './pages/expenses/ExpenseApprovalsPage';
import { ExpenseBudgetsPage } from './pages/expenses/ExpenseBudgetsPage';
import { ExpenseCategoriesPage } from './pages/expenses/ExpenseCategoriesPage';
import { InventoryOverviewPage } from './pages/inventory/InventoryOverviewPage';
import { InventoryItemsPage } from './pages/inventory/InventoryItemsPage';
import { InventoryWarehousesPage } from './pages/inventory/InventoryWarehousesPage';
import { InventoryMovementsPage } from './pages/inventory/InventoryMovementsPage';
import { InventorySuppliersPage } from './pages/inventory/InventorySuppliersPage';
import { InventoryProcurementPage } from './pages/inventory/InventoryProcurementPage';
import { InventoryAssetsIntegrationsPage } from './pages/inventory/InventoryAssetsIntegrationsPage';
import { InventoryAiCopilotPage } from './pages/inventory/InventoryAiCopilotPage';
import { InventoryAnalyticsPage } from './pages/inventory/InventoryAnalyticsPage';
import AnalyticsPage from './pages/modules/AnalyticsPage';
import { ManagePermissionsPage } from './pages/ManagePermissionsPage';
import { AccountCreatorPage } from './pages/AccountCreatorPage';
import AdminPanelPage from './pages/admin/AdminPanelPage';
import ProfilePage from './pages/ProfilePage';

// ── TanStack Query client ──
const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      const key = query.queryKey;
      const isAiQuery =
        Array.isArray(key) &&
        key.some((k) => typeof k === 'string' && (k.toLowerCase() === 'ai' || k.toLowerCase().includes('ai')));

      if (isAiQuery) {
        const err = error as { response?: { data?: { error?: string; detail?: string; message?: string } }; message?: string };
        const msg = err.response?.data?.error || err.response?.data?.detail || err.response?.data?.message || err.message || 'AI processing failed.';
        toast.error(`AI Failure: ${msg}`, { autoClose: 6000 });
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: (failureCount, error: any) => {
        // Do NOT retry 4xx/5xx errors on AI endpoints to avoid cascading rate limits
        if (error?.response?.status && error.response.status >= 400) return false;
        return failureCount < 1;
      },
    },
  },
});

// Scroll to top upon route change
const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

// ── Protected route: redirects to /signin if not authenticated ──
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    // Silent session restore in progress — show nothing to avoid flash
    return (
      <div className="flex items-center justify-center h-screen bg-white">
        <div className="flex flex-col items-center gap-4">
          <LoaderCircle className="w-10 h-10 text-[#f97316] animate-spin" aria-hidden="true" />
          <p className="text-xs text-[#6b6b6b] font-mono">Restoring session...</p>
        </div>
      </div>
    );
  }

  return isAuthenticated ? <>{children}</> : <Navigate to="/signin" replace />;
};

// ── Public route: redirects to /dashboard if already logged in ──
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;

  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <>{children}</>;
};

// ── Super Admin route: redirects to /dashboard if user is not super_admin ──
const SuperAdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  return user?.role === 'super_admin' ? <>{children}</> : <Navigate to="/dashboard" replace />;
};

// ── Account Creator route: accessible to super_admin, admin, and hr ──
const AccountCreatorRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  const isAllowed = user?.role === 'super_admin' || user?.role === 'admin' || user?.role === 'hr';
  return isAllowed ? <>{children}</> : <Navigate to="/dashboard" replace />;
};

// ── Admin Panel route: exclusively super_admin and admin ──
const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  const isAllowed = user?.role === 'super_admin' || user?.role === 'admin';
  return isAllowed ? <>{children}</> : <Navigate to="/dashboard" replace />;
};

// ── Workspace Module Subscription & RBAC Route: checks org subscription + user role access ──
const ModuleRoute: React.FC<{
  module: PermissionModule;
  allowedRoles?: Role[];
  children?: React.ReactNode;
}> = ({ module, allowedRoles, children }) => {
  const { user, organization, isLoading } = useAuth();
  const { checkAccess } = useModuleAccess();

  if (isLoading) return null;

  // 1. Workspace primaryFocus check
  const isEnabled = isModuleEnabledForOrg(organization, module);
  if (!isEnabled) {
    return <Navigate to="/dashboard" replace />;
  }

  // 2. Allowed roles check (if explicitly supplied)
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  // 3. Dynamic permissions / default RBAC check
  if (user && user.role !== 'super_admin' && !checkAccess(module)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};

// ── Placeholder pages for stub routes ──
const PlaceholderPage: React.FC<{ title: string }> = ({ title }) => (
  <div className="flex items-center justify-center min-h-[60vh]">
    <p className="text-slate-400 text-sm">{title} — coming soon</p>
  </div>
);

// ── Synchronizes browser tab favicon with tenant branding ──
const FaviconSynchronizer: React.FC = () => {
  const { organization } = useAuth();

  React.useEffect(() => {
    const iconUrl = organization?.faviconUrl || organization?.logoUrl;
    if (iconUrl) {
      let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'shortcut icon';
        document.getElementsByTagName('head')[0].appendChild(link);
      }
      link.href = iconUrl;
    }
    if (organization?.name) {
      document.title = `${organization.name} — Nebula Hub`;
    }
  }, [organization?.faviconUrl, organization?.logoUrl, organization?.name]);

  return null;
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <>
          <ScrollToTop />
          <FaviconSynchronizer />

          {/* Toastify container — styled to match the orange and white theme */}
          <ToastContainer
            position="top-right"
            autoClose={4000}
            hideProgressBar={false}
            newestOnTop
            closeOnClick
            pauseOnHover
            theme="light"
            className="theme-toast-container"
            progressClassName="theme-toast-progress"
            toastStyle={{
              background: '#fff7ed',
              border: '1px solid #fed7aa',
              color: '#ea580c',
              fontSize: '13px',
              borderRadius: '12px',
            }}
          />

          <Routes>
            {/* ── Public routes ── */}
            <Route path="/" element={<LandingPage />} />
            <Route
              path="/signup"
              element={
                <PublicRoute>
                  <SignUpPage />
                </PublicRoute>
              }
            />
            <Route
              path="/signin"
              element={
                <PublicRoute>
                  <SignInPage />
                </PublicRoute>
              }
            />

            {/* ── Public Careers & Offer E-Sign Portal ── */}
            <Route path="/careers/:tenantSlug" element={<CareersPortalPage />} />
            <Route path="/careers/:tenantSlug/jobs/:jobId" element={<PublicJobDetailsPage />} />
            <Route path="/offers/sign/:token" element={<CandidateOfferSigningPage />} />

            {/* ── Protected app shell ── */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />

              {/* ── CRM Module Routes ── */}
              <Route element={<ModuleRoute module="crm" />}>
                <Route path="crm" element={<CrmPage />} />
                <Route path="crm/leads" element={<LeadsPage />} />
                <Route path="crm/pipeline" element={<PipelinePage />} />
                <Route path="crm/contacts" element={<ContactsPage />} />
                <Route path="crm/companies" element={<CompaniesPage />} />
                <Route path="crm/companies/:id/360" element={<Account360Page />} />
                <Route path="crm/account-360/:id" element={<Account360Page />} />
                <Route path="crm/deals" element={<DealsPage />} />
                <Route path="crm/quotes" element={<QuotesPage />} />
                <Route path="crm/orders" element={<QuotesPage />} />
                <Route path="crm/invoices" element={<QuotesPage />} />
                <Route path="crm/contracts" element={<QuotesPage />} />
                <Route path="crm/targets" element={<QuotesPage />} />
                <Route path="crm/workflows" element={<WorkflowsPage />} />
                <Route path="crm/sequences" element={<SequencesPage />} />
                <Route path="crm/tickets" element={<TicketsPage />} />
                <Route path="crm/analytics" element={<CrmAnalyticsPage />} />
                <Route path="crm/reports" element={<CrmAnalyticsPage />} />
                <Route path="crm/settings" element={<CrmSettingsPage />} />
              </Route>

              {/* ── HRMS Module Routes ── */}
              <Route element={<ModuleRoute module="hrms" />}>
                <Route path="hrms" element={<HrmsPage />} />
                <Route path="hrms/employees" element={<EmployeesPage />} />
                <Route path="hrms/attendance" element={<AttendancePage />} />
                <Route path="hrms/leave" element={<LeavePage />} />
                <Route path="hrms/departments" element={<DepartmentsPage />} />
                <Route path="hrms/holidays" element={<HolidaysPage />} />
                <Route path="hrms/documents" element={<DocumentsPage />} />
                <Route path="hrms/org-chart" element={<OrgChartPage />} />
                <Route path="hrms/payroll" element={<PayrollPage />} />
                <Route path="hrms/performance" element={<PerformancePage />} />
                <Route path="hrms/lifecycle" element={<LifecyclePage />} />
                <Route path="hrms/talent-planning" element={<TalentPlanningPage />} />
                <Route path="hrms/settings" element={<HrSettingsPage />} />
              </Route>

              {/* ── Recruitment Module Routes ── */}
              <Route element={<ModuleRoute module="recruitment" />}>
                <Route path="recruitment" element={<RecruitmentDashboardPage />} />
                <Route path="recruitment/jobs" element={<JobsPage />} />
                <Route path="recruitment/requisitions" element={<RequisitionsPage />} />
                <Route path="recruitment/pipeline" element={<RecruitmentPipelinePage />} />
                <Route path="recruitment/candidates" element={<CandidatesPage />} />
                <Route path="recruitment/interviews" element={<InterviewsPage />} />
                <Route path="recruitment/offers" element={<OffersPage />} />
                <Route path="recruitment/settings" element={<RecruitmentSettingsPage />} />
                <Route path="recruitment/talent-pools" element={<TalentPoolsPage />} />
                <Route path="recruitment/referrals" element={<ReferralsPage />} />
                <Route path="recruitment/analytics" element={<RecruitmentAnalyticsPage />} />
                <Route path="recruitment/compliance" element={<EeoCompliancePage />} />
              </Route>

              {/* ── Expenses Module Routes ── */}
              <Route element={<ModuleRoute module="expenses" />}>
                <Route path="expenses" element={<ExpensesOverviewPage />} />
                <Route path="expenses/my-claims" element={<MyExpensesPage />} />
                <Route path="expenses/approvals" element={<ExpenseApprovalsPage />} />
                <Route path="expenses/budgets" element={<ExpenseBudgetsPage />} />
                <Route path="expenses/categories" element={<ExpenseCategoriesPage />} />
              </Route>

              {/* ── Inventory Module Routes ── */}
              <Route element={<ModuleRoute module="inventory" />}>
                <Route path="inventory" element={<InventoryOverviewPage />} />
                <Route path="inventory/items" element={<InventoryItemsPage />} />
                <Route path="inventory/warehouses" element={<InventoryWarehousesPage />} />
                <Route path="inventory/movements" element={<InventoryMovementsPage />} />
                <Route path="inventory/suppliers" element={<InventorySuppliersPage />} />
                <Route path="inventory/procurement" element={<InventoryProcurementPage />} />
                <Route path="inventory/assets" element={<InventoryAssetsIntegrationsPage />} />
                <Route path="inventory/ai" element={<InventoryAiCopilotPage />} />
                <Route path="inventory/analytics" element={<InventoryAnalyticsPage />} />
              </Route>

              {/* ── Analytics Module Routes ── */}
              <Route element={<ModuleRoute module="analytics" />}>
                <Route path="analytics" element={<AnalyticsPage />} />
              </Route>
              <Route path="settings" element={<PlaceholderPage title="Settings" />} />
              <Route path="org" element={<PlaceholderPage title="Organization" />} />
              <Route
                path="admin-panel"
                element={
                  <AdminRoute>
                    <AdminPanelPage />
                  </AdminRoute>
                }
              />
              <Route
                path="accounts"
                element={
                  <AccountCreatorRoute>
                    <AccountCreatorPage />
                  </AccountCreatorRoute>
                }
              />
              <Route
                path="permissions"
                element={
                  <SuperAdminRoute>
                    <ManagePermissionsPage />
                  </SuperAdminRoute>
                }
              />
              <Route
                path="org/permissions"
                element={
                  <SuperAdminRoute>
                    <ManagePermissionsPage />
                  </SuperAdminRoute>
                }
              />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* ── Wildcard ── */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
