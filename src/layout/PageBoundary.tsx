import { RefreshCw, WifiOff } from 'lucide-react';
import { Component, Suspense, type ReactNode } from 'react';
import { Button } from '../shared/components/Button';
import { Card } from '../shared/components/Card';
import { EmptyState } from '../shared/components/EmptyState';

interface BoundaryState {
  hasError: boolean;
}

/** Shown when a page's code could not be downloaded (offline before it was ever opened, or a failed deploy). */
class PageLoadErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <Card>
        <EmptyState
          icon={<WifiOff size={22} />}
          title="This page could not be loaded"
          description="Check your internet connection, then reload. Your saved data is safe."
          action={
            <Button icon={<RefreshCw size={16} />} onClick={() => window.location.reload()}>
              Reload
            </Button>
          }
        />
      </Card>
    );
  }
}

/**
 * Wraps the routed page: a quiet placeholder while its chunk downloads, and a reload card if it fails.
 * `resetKey` (the path) clears the error when the user goes to another page.
 */
export const PageBoundary = ({ resetKey, children }: { resetKey: string; children: ReactNode }) => (
  <PageLoadErrorBoundary key={resetKey}>
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>{children}</Suspense>
  </PageLoadErrorBoundary>
);
