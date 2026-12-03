export function createSceneFrames(host, render) {
  let pending = null;
  let disposed = false;
  let visible = typeof IntersectionObserver !== 'function';

  function cancel() {
    if (pending === null) return;
    cancelAnimationFrame(pending);
    pending = null;
  }

  function request() {
    if (disposed || pending !== null || !visible || document.hidden) return;
    pending = requestAnimationFrame(() => {
      pending = null;
      if (!disposed && visible && !document.hidden) render();
    });
  }

  function visibilityChanged() {
    if (visible && !document.hidden) request();
    else cancel();
  }

  const resize = new ResizeObserver(request);
  resize.observe(host);
  const intersection = visible ? null : new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visibilityChanged();
  });
  intersection?.observe(host);
  document.addEventListener('visibilitychange', visibilityChanged);

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancel();
    resize.disconnect();
    intersection?.disconnect();
    document.removeEventListener('visibilitychange', visibilityChanged);
  }

  return { request, dispose };
}
