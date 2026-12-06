import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

const THEME_STORAGE_KEY = 'theme';

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
  }, [isDark]);
  return (
    <Button variant="ghost" size="icon" aria-label="Toggle theme" onClick={() => setIsDark((dark) => !dark)}>
      {isDark ? <Sun /> : <Moon />}
    </Button>
  );
}
