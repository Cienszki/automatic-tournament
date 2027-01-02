"use client";

import { useEffect } from 'react';
import { AlertTriangle, RefreshCw, Home, Bug } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { reportError } from '@/lib/error-reporting';

// Every page carries this one, so its card and buttons are written out instead of taken from
// src/components/ui, whose class merger alone is 9 kB (WP-11).
const BUTTON = 'inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0';
const MAIN = `${BUTTON} h-11 px-8 bg-primary text-primary-foreground hover:bg-primary/90`;
const OTHER = `${BUTTON} h-10 px-4 py-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground`;

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('errorPages.error');

  useEffect(() => {
    reportError(error, { source: 'error-boundary-page' });
  }, [error]);

  const handleReport = () => {
    reportError(error, {
      source: 'user-report',
      url: window.location.href,
      userAgent: navigator.userAgent,
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-100 dark:from-gray-900 dark:to-gray-800 px-4">
      <div className="w-full max-w-md rounded-lg border bg-card text-center text-card-foreground shadow-xl">
        <div className="flex flex-col space-y-4 p-6">
          <div className="flex justify-center">
            <AlertTriangle className="w-16 h-16 text-red-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
            {t('heading')}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {t('description')}
          </div>
        </div>
        
        <div className="space-y-4 p-6 pt-0">
          <div className="space-y-3">
            <button type="button" onClick={reset} className={MAIN}>
              <RefreshCw className="w-4 h-4 mr-2" />
              {t('tryAgain')}
            </button>
            
            <button type="button" onClick={() => { window.location.href = '/'; }} className={OTHER}>
              <Home className="w-4 h-4 mr-2" />
              {t('homePage')}
            </button>
            
            <button type="button" onClick={handleReport} className={OTHER}>
              <Bug className="w-4 h-4 mr-2" />
              {t('reportBug')}
            </button>
          </div>
          
          {process.env.NODE_ENV === 'development' && (
            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <details className="text-left">
                <summary className="text-sm text-gray-500 cursor-pointer hover:text-gray-700">
                  {t('errorDetails')}
                </summary>
                <pre className="mt-2 text-xs text-red-600 dark:text-red-400 bg-gray-100 dark:bg-gray-800 p-2 rounded overflow-auto max-h-32">
                  {error.message}
                  {error.digest && `\nDigest: ${error.digest}`}
                </pre>
              </details>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
