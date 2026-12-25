import { Component, type ReactNode } from 'react';

/** A rendering fault must not leave a citizen with a blank screen and no way to call for help. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="min-h-dvh bg-[#faf8f3] px-6 py-16 text-center text-[#1d261f]">
        <p className="font-editorial text-xl font-medium">Something went wrong · કંઈક ખોટું થયું · कुछ गड़बड़ हुई</p>
        <p className="mt-3 text-sm">Your saved cases are still on this phone.</p>
        <button type="button" onClick={() => window.location.reload()} className="mt-6 min-h-[48px] rounded-full bg-[#3a5a40] px-6 text-sm font-medium text-[#faf9f6]">
          Reload · ફરી ખોલો
        </button>
        <p className="mt-6">
          <a href="tel:112" className="inline-flex min-h-[48px] items-center text-sm font-semibold text-[#8c4332] underline">Emergency: dial 112</a>
        </p>
      </div>
    );
  }
}
