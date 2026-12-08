import { Moon, Sun } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { useTheme } from '@/hooks/useTheme';
import { Button } from '@/components/common/Button';

export function AuthLayout() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--mp-bg-canvas)] text-[var(--mp-text-primary)]">
      <header className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[var(--mp-primary)] text-xs font-bold text-[var(--mp-primary-fg)]"
          >
            M
          </span>
          <span className="text-base font-semibold tracking-tight">marketpulse.</span>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Light</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Dark</span>
            </>
          )}
        </Button>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-[420px]">
          <Outlet />
        </div>
      </main>

      <footer className="py-5 text-center text-xs text-[var(--mp-text-muted-canvas)]">
        Educational B2B ABM/GTM Workspace · Phase 04 Shell Foundation
      </footer>
    </div>
  );
}

export default AuthLayout;
