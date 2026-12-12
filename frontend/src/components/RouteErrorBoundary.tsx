import { Component, type ErrorInfo, type ReactNode } from "react";

import { ErrorPage } from "./ErrorPage";

type RouteErrorBoundaryProps = Readonly<{ children: ReactNode }>;
type RouteErrorBoundaryState = Readonly<{ hasError: boolean }>;

export class RouteErrorBoundary extends Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  state: RouteErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Route rendering failed.", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorPage mode="500" onRetry={() => window.location.reload()} />
      );
    }
    return this.props.children;
  }
}
