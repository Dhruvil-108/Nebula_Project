import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Menu, X, LogOut } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '../../contexts/AuthContext';
import { ProfileAvatar } from '../profile/ProfileAvatar';
import { CrmNotificationBell } from '../crm/CrmNotificationBell';

interface TopBarProps {
  mobileOpen: boolean;
  onMobileToggle: () => void;
  pageTitle?: string;
  breadcrumbs?: { label: string; href?: string }[];
  onOpenQuickJump?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  mobileOpen,
  onMobileToggle,
  pageTitle = 'Dashboard',
  breadcrumbs = [],
  onOpenQuickJump,
}) => {
  const { organization, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/signin');
    } catch (err) {
      console.error('Logout error:', err);
      navigate('/signin');
    }
  };


  return (
    <header
      className="post-login-topbar flex-shrink-0 h-12 flex items-center gap-2.5 px-3 md:px-4 border-b sticky top-0 z-30"
      style={{
        background: 'var(--pl-topbar-bg)',
        borderColor: 'var(--pl-topbar-border)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        boxShadow: '0 1px 0 0 var(--pl-border), 0 2px 12px -4px rgba(0,0,0,0.04)',
      }}
    >
      {/* Hamburger — mobile only */}
      <button
        onClick={onMobileToggle}
        className="md:hidden flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150 focus-visible:outline-none"
        style={{ color: 'var(--pl-text-muted)', background: 'transparent' }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--pl-brand-xlight)'; e.currentTarget.style.color = 'var(--pl-text-primary)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--pl-text-muted)'; }}
        aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
      >
        {mobileOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
      </button>

      {/* Page title */}
      <div className="flex-1 min-w-0">
        {breadcrumbs.length > 0 ? (
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <span style={{ color: 'var(--pl-border-strong)' }} className="text-xs">/</span>}
                <span
                  className={clsx('text-sm', idx === breadcrumbs.length - 1 ? 'font-semibold' : 'font-normal')}
                  style={{ color: idx === breadcrumbs.length - 1 ? 'var(--pl-text-primary)' : 'var(--pl-text-muted)' }}
                >
                  {crumb.label}
                </span>
              </React.Fragment>
            ))}
          </nav>
        ) : (
          <div className="flex items-center gap-2.5">
            <h1 className="text-sm font-semibold truncate" style={{ color: 'var(--pl-text-primary)' }}>
              {pageTitle}
            </h1>
            {organization && (
              <span
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider"
                style={{
                  background: 'linear-gradient(135deg, #fff7ed 0%, #fff3e8 100%)',
                  border: '1px solid var(--pl-brand-border)',
                  color: 'var(--pl-text-brand)',
                }}
              >
                {organization.logoUrl ? (
                  <img
                    src={organization.logoUrl}
                    alt=""
                    className="w-3.5 h-3.5 rounded object-contain flex-shrink-0"
                  />
                ) : null}
                {organization.name}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Global search */}
      <button
        type="button"
        onClick={onOpenQuickJump}
        className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg cursor-pointer transition-all duration-150 w-48 text-left"
        style={{ background: 'var(--pl-surface)', border: '1px solid var(--pl-border)' }}
        onMouseEnter={(e) => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--pl-brand-border)'; el.style.boxShadow = '0 0 0 3px var(--pl-brand-soft)'; }}
        onMouseLeave={(e) => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--pl-border)'; el.style.boxShadow = 'none'; }}
        title="Open Quick Jump (Ctrl + K)"
      >
        <Search className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--pl-text-faint)' }} />
        <span className="text-[13px] flex-1 select-none" style={{ color: 'var(--pl-text-faint)' }}>Search...</span>
        <kbd
          className="text-[9px] font-mono px-1 py-0.5 rounded"
          style={{ background: 'var(--pl-canvas)', border: '1px solid var(--pl-border-strong)', color: 'var(--pl-text-muted)' }}
        >
          ⌘K
        </kbd>
      </button>

      {/* Notifications */}
      <CrmNotificationBell />

      {/* Logout button */}
      <button
        type="button"
        onClick={handleLogout}
        className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all duration-150 cursor-pointer"
        title="Sign Out"
        aria-label="Sign Out"
      >
        <LogOut className="w-4 h-4" />
      </button>


      {/* Profile avatar */}
      {user && (
        <button
          type="button"
          onClick={() => navigate('/dashboard/profile')}
          className="flex-shrink-0 rounded-xl transition-all duration-150 focus-visible:outline-none hover:scale-105 active:scale-95"
          style={{ boxShadow: '0 0 0 2px transparent' }}
          onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 0 0 2px var(--pl-brand-border)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.boxShadow = '0 0 0 2px transparent'; }}
          title={`${user.fullName} — open profile`}
          aria-label="Open profile"
        >
          <ProfileAvatar
            fullName={user.fullName}
            sizeClass="w-8 h-8"
            textClass="text-xs"
            accentColor="#f97316"
            editable={false}
            roundedClass="rounded-lg"
          />
        </button>
      )}
    </header>
  );
};
