import { Component, type ReactNode } from 'react';
import { Empty } from './controls';

export class WebGLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return <Empty title="3D preview unavailable" note="Your browser could not start WebGL. Turn on hardware acceleration, or open this page in another browser." />;
    return this.props.children;
  }
}
