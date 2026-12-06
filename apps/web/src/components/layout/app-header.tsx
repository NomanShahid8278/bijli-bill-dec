import { BarChart3, FileStack, GitCompareArrows, Menu, ScanLine } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { BillList } from '@/features/bills/components/bill-list';
import { navigate, routes, type AppRoute } from '@/lib/router';
import { cn } from '@/lib/utils';
import { AppLogo } from './app-logo';
import { HealthIndicator } from './health-indicator';
import { ThemeToggle } from './theme-toggle';

const NAV_ITEMS = [
  { path: routes.home(), routeName: 'home', label: 'Decode', icon: ScanLine },
  { path: routes.compare(), routeName: 'compare', label: 'Compare', icon: GitCompareArrows },
  { path: routes.batch(), routeName: 'batch', label: 'Generate results', icon: FileStack },
] as const;

const isActive = (route: AppRoute, routeName: string) => route.name === routeName || (routeName === 'home' && route.name === 'bill');

export function AppHeader({ route }: { route: AppRoute }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent title="Menu">
            <nav className="grid gap-1">
              {NAV_ITEMS.map((item) => (
                <Button
                  key={item.routeName}
                  variant={isActive(route, item.routeName) ? 'secondary' : 'ghost'}
                  className="justify-start"
                  onClick={() => {
                    navigate(item.path);
                    setIsMenuOpen(false);
                  }}
                >
                  <item.icon /> {item.label}
                </Button>
              ))}
            </nav>
            <div className="min-h-0 flex-1">
              <BillList activeBillId={route.name === 'bill' ? route.billId : undefined} onSelect={() => setIsMenuOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>
        <AppLogo />
        <nav className="ml-6 hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => (
            <Button
              key={item.routeName}
              variant="ghost"
              size="sm"
              onClick={() => navigate(item.path)}
              className={cn('text-muted-foreground', isActive(route, item.routeName) && 'text-foreground bg-muted')}
            >
              <item.icon /> {item.label}
            </Button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <HealthIndicator />
          <a href={`#${routes.batch()}`} className="hidden sm:block">
            <Button variant="outline" size="sm">
              <BarChart3 /> CSVs
            </Button>
          </a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
