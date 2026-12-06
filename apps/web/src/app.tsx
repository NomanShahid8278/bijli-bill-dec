import { AnimatePresence, motion } from 'motion/react';
import { AppHeader } from './components/layout/app-header';
import { useHashRoute, type AppRoute } from './lib/router';
import { BatchPage } from './pages/batch-page';
import { BillPage } from './pages/bill-page';
import { ComparePage } from './pages/compare-page';
import { HomePage } from './pages/home-page';

function renderPage(route: AppRoute) {
  switch (route.name) {
    case 'home':
      return <HomePage />;
    case 'bill':
      return <BillPage billId={route.billId} />;
    case 'compare':
      return <ComparePage firstBillId={route.firstBillId} secondBillId={route.secondBillId} />;
    case 'batch':
      return <BatchPage />;
  }
}

export function App() {
  const route = useHashRoute();
  const pageKey = route.name === 'bill' ? `bill-${route.billId}` : route.name;
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-aurora" />
      <div className="pointer-events-none fixed inset-0 -z-10 bg-grid opacity-60" />
      <AppHeader route={route} />
      <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          <motion.div key={pageKey} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            {renderPage(route)}
          </motion.div>
        </AnimatePresence>
      </main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        Bijli Decoder · values are read from your bill by AI and checked in code — always confirm against the printed bill.
      </footer>
    </div>
  );
}
