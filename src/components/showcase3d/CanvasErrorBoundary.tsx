import React from 'react';

interface State {
  hasError: boolean;
}

export class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  State
> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch() {
    // Gracefully downgrade to CSS cinematic backdrop if WebGL context cannot start
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#05030A] via-[#1B0933] to-[#2B0F08]">
            <div className="absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-orange-600/40 via-orange-500/30 to-orange-500/50 blur-3xl animate-pulse" />
          </div>
        )
      );
    }
    return this.props.children;
  }
}
