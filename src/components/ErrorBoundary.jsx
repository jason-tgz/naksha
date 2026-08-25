import React from 'react';

/** Catches render errors inside the Canvas and reports them on the page,
 *  instead of leaving a silent blank viewport. */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error('[scene]', error, info);
    document.title = `ERR: ${error.message}`;
    const el = document.createElement('pre');
    el.id = 'fatal';
    el.style.cssText =
      'position:fixed;left:290px;top:12px;right:12px;max-height:60%;overflow:auto;' +
      'z-index:9999;background:#fdf6f3;color:#7a1f10;padding:14px;border-radius:8px;' +
      'font:12px Consolas,monospace;white-space:pre-wrap';
    el.textContent = `${error.message}\n\n${(info && info.componentStack) || ''}`;
    document.body.appendChild(el);
  }

  render() {
    if (this.state.error) return null;
    return this.props.children;
  }
}
