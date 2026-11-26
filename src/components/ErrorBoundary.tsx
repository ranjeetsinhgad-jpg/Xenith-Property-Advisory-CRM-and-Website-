import React from 'react';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../firebase';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isQuotaError: boolean;
  isPermissionError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      isQuotaError: false,
      isPermissionError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error?.message || 'An unexpected error occurred.';
    let readable = raw;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.error === 'string') {
        readable = `${parsed.error}${parsed.path ? ` (path: ${parsed.path})` : ''}`;
      }
    } catch {
      // Plain error message
    }
    const lower = readable.toLowerCase();
    return {
      hasError: true,
      errorMessage: readable,
      isQuotaError: lower.includes('quota exceeded'),
      isPermissionError:
        lower.includes('missing or insufficient permissions') ||
        lower.includes('permission_denied'),
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const upgradeUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white max-w-md w-full rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">
                {this.state.isQuotaError
                  ? 'Daily Free Tier Quota Reached'
                  : this.state.isPermissionError
                  ? 'Access Restricted'
                  : 'Something Went Wrong'}
              </h1>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {this.state.isQuotaError
                  ? 'Your Firebase free-tier daily read/write limit has been reached. Free quotas reset automatically tomorrow with zero charges.'
                  : this.state.isPermissionError
                  ? 'You do not have permission to access this resource. Ensure your account email is verified and your role is configured.'
                  : this.state.errorMessage}
              </p>
            </div>
          </div>

          {this.state.isQuotaError && (
            <p className="text-xs text-slate-500">
              You can review database usage details in the{' '}
              <a
                href={upgradeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 font-medium underline"
              >
                Firebase Console
              </a>
              .
            </p>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reload Application
            </button>
          </div>
        </div>
      </div>
    );
  }
}
