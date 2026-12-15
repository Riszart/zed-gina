export function initAntiInspect(onDetectDevTools) {
  if (typeof window === 'undefined') return () => {};

  const handleContextMenu = (e) => {
    e.preventDefault();
    return false;
  };

  const handleKeyDown = (e) => {
    const key = (e.key || '').toUpperCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;

    // Bloquear F12
    if (key === 'F12' || e.keyCode === 123) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }

    // Bloquear Ctrl+Shift+I / J / C (y Cmd+Option+I / J / C en macOS)
    if ((ctrlOrMeta && e.shiftKey && ['I', 'J', 'C', 'K'].includes(key)) ||
        (e.metaKey && e.altKey && ['I', 'J', 'C'].includes(key))) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }

    // Bloquear Ver código fuente (Ctrl+U / Cmd+U) y Guardar página (Ctrl+S / Cmd+S)
    if (ctrlOrMeta && ['U', 'S'].includes(key)) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
    return true;
  };

  const handleDragStart = (e) => {
    if (e.target && e.target.tagName === 'IMG') {
      e.preventDefault();
    }
  };

  const checkDevToolsOpen = () => {
    if (typeof onDetectDevTools !== 'function') return;
    if (window.outerWidth > 0 && window.outerHeight > 0) {
      const widthDiff = window.outerWidth - window.innerWidth;
      const heightDiff = window.outerHeight - window.innerHeight;
      const isDocked = widthDiff > 170 || heightDiff > 170;
      onDetectDevTools(isDocked);
    }
  };

  document.addEventListener('contextmenu', handleContextMenu);
  document.addEventListener('keydown', handleKeyDown, true);
  document.addEventListener('dragstart', handleDragStart);
  window.addEventListener('resize', checkDevToolsOpen);
  const intervalId = window.setInterval(checkDevToolsOpen, 1200);

  return () => {
    document.removeEventListener('contextmenu', handleContextMenu);
    document.removeEventListener('keydown', handleKeyDown, true);
    document.removeEventListener('dragstart', handleDragStart);
    window.removeEventListener('resize', checkDevToolsOpen);
    window.clearInterval(intervalId);
  };
}
