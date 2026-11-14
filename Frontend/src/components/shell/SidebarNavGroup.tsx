import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';
import { createPortal } from 'react-dom';

interface SubItem {
  to: string;
  icon: React.ReactNode;
  label: string;
}

interface SidebarNavGroupProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  collapsed: boolean;
  subItems: SubItem[];
}

export const SidebarNavGroup: React.FC<SidebarNavGroupProps> = ({
  to,
  icon,
  label,
  collapsed,
  subItems,
}) => {
  const location = useLocation();
  const currentPath = location.pathname.replace(/\/$/, '');
  const groupPath = to.replace(/\/$/, '');

  // Check if current route is the group root or any sub-route
  const isExactGroupRoute = currentPath === groupPath;
  const isInsideGroupRoute = currentPath.startsWith(groupPath + '/');
  const isAnySubRouteActive = subItems.some((sub) => {
    const target = sub.to.replace(/\/$/, '');
    return currentPath === target || currentPath.startsWith(target + '/');
  });
  const isGroupActive = isExactGroupRoute || isInsideGroupRoute || isAnySubRouteActive;

  const [open, setOpen] = useState(isGroupActive);
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const [flyoutPosition, setFlyoutPosition] = useState({ top: 0, left: 0 });
  const groupRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-expand group if navigated into
  React.useEffect(() => {
    if (isGroupActive) {
      setOpen(true);
    }
  }, [isGroupActive]);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  const updateFlyoutPosition = () => {
    const rect = groupRef.current?.getBoundingClientRect();
    if (!rect) return;

    setFlyoutPosition({
      top: Math.max(12, Math.min(rect.top, window.innerHeight - 560)),
      left: rect.right + 12,
    });
  };

  const openFlyout = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    updateFlyoutPosition();
    setFlyoutOpen(true);
  };

  const closeFlyout = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setFlyoutOpen(false);
    }, 120);
  };

  useEffect(() => {
    if (!flyoutOpen) return;

    const handleViewportChange = () => updateFlyoutPosition();
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);
    return () => {
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [flyoutOpen]);

  if (collapsed) {
    return (
      <div
        ref={groupRef}
        className="relative"
        onMouseEnter={openFlyout}
        onMouseLeave={closeFlyout}
        onFocus={openFlyout}
      >
        <NavLink
          to={to}
          aria-label={`${label} menu`}
          className={clsx(
            'post-login-nav-item group relative flex items-center justify-center px-3 py-2 rounded-xl select-none focus-visible:outline-none transition-all duration-150',
            isGroupActive
              ? 'post-login-nav-active bg-white text-slate-900 border border-slate-200/90 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 border border-transparent font-medium'
          )}
        >
          {isGroupActive && (
            <span
              className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#ea580c]"
              aria-hidden="true"
            />
          )}
          <span
            className="flex-shrink-0 w-5 h-5 flex items-center justify-center transition-colors duration-150"
            style={{
              color: isGroupActive ? '#ea580c' : '#64748b',
            }}
          >
            {icon}
          </span>
        </NavLink>

        {flyoutOpen &&
          createPortal(
            <div
              className="sidebar-collapsed-flyout"
              style={{ top: flyoutPosition.top, left: flyoutPosition.left }}
              onMouseEnter={openFlyout}
              onMouseLeave={closeFlyout}
              role="menu"
              aria-label={`${label} submenu`}
            >
              <div className="sidebar-collapsed-flyout-header">
                <span className="sidebar-collapsed-flyout-icon">{icon}</span>
                <span>{label}</span>
              </div>
              <div className="sidebar-collapsed-flyout-list">
                {subItems.map((sub) => {
                  const isExactRoot = sub.to === to;
                  const targetPath = sub.to.replace(/\/$/, '');
                  const isSubActive = isExactRoot
                    ? currentPath === targetPath
                    : currentPath === targetPath || currentPath.startsWith(targetPath + '/');

                  return (
                    <NavLink
                      key={sub.to}
                      to={sub.to}
                      end={isExactRoot}
                      role="menuitem"
                      className={clsx(
                        'sidebar-collapsed-flyout-item',
                        isSubActive && 'sidebar-collapsed-flyout-item-active'
                      )}
                    >
                      <span className="sidebar-collapsed-flyout-item-icon">{sub.icon}</span>
                      <span className="truncate">{sub.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }

  return (
    <div className="space-y-0.5">
      {/* Group header button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className={clsx(
          'post-login-nav-item w-full group relative flex items-center gap-3 px-3 py-2 rounded-xl text-sm select-none focus-visible:outline-none transition-all duration-150',
          isGroupActive
            ? 'post-login-nav-active bg-white text-slate-900 border border-slate-200/90 shadow-2xs font-semibold'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 border border-transparent font-medium'
        )}
        aria-expanded={open}
      >
        {isGroupActive && (
          <span
            className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#ea580c]"
            aria-hidden="true"
          />
        )}

        <span
          className="flex-shrink-0 w-5 h-5 flex items-center justify-center transition-colors duration-150"
          style={{
            color: isGroupActive ? '#ea580c' : '#64748b',
          }}
        >
          {icon}
        </span>

        <span
          className="flex-1 text-left truncate text-[13px] tracking-tight transition-colors duration-150"
          style={{
            color: isGroupActive ? '#0f172a' : '#475569',
            fontWeight: isGroupActive ? 600 : 500,
          }}
        >
          {label}
        </span>

        <ChevronDown
          className="w-3.5 h-3.5 flex-shrink-0 transition-transform duration-200"
          style={{
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            color: isGroupActive ? '#ea580c' : '#94a3b8',
          }}
        />
      </button>

      {/* Sub-items */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="relative ml-5 pl-3.5 my-1 space-y-0.5 border-l border-slate-200/90">
              {subItems.map((sub) => {
                const isExactRoot = sub.to === to;
                const targetPath = sub.to.replace(/\/$/, '');
                const isSubActive = isExactRoot
                  ? currentPath === targetPath
                  : currentPath === targetPath || currentPath.startsWith(targetPath + '/');

                return (
                  <NavLink
                    key={sub.to}
                    to={sub.to}
                    end={isExactRoot}
                    className={clsx(
                      'group relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] select-none focus-visible:outline-none transition-all duration-150',
                      isSubActive
                        ? 'bg-slate-900 text-white font-medium shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
                    )}
                  >
                    {/* Active connector node on the tree rail */}
                    {isSubActive && (
                      <span
                        className="absolute -left-[18px] top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-slate-900 ring-2 ring-[#fafafb]"
                        aria-hidden="true"
                      />
                    )}

                    {/* Icon */}
                    <span
                      className={clsx(
                        'w-4 h-4 flex items-center justify-center transition-colors duration-150 flex-shrink-0',
                        isSubActive
                          ? 'text-orange-400'
                          : 'text-slate-400 group-hover:text-slate-600'
                      )}
                    >
                      {sub.icon}
                    </span>

                    {/* Label */}
                    <span className="truncate flex-1 tracking-tight">{sub.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
