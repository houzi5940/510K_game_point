import React from 'react';

interface LoadingOverlayProps {
  visible: boolean;
  message?: string;
}

export function LoadingOverlay({ visible, message = '加载中...' }: LoadingOverlayProps) {
  if (!visible) return null;

  return (
    <div className="loading-overlay">
      <div className="loading-spinner"></div>
      <div className="loading-message">{message}</div>
    </div>
  );
}

interface ErrorBannerProps {
  message: string | null;
  onDismiss: () => void;
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  if (!message) return null;

  return (
    <div className="error-banner">
      <span className="error-banner-icon">⚠️</span>
      <span className="error-banner-text">{message}</span>
      <button onClick={onDismiss} className="error-banner-dismiss">
        ✕
      </button>
    </div>
  );
}

// Toast 组件预留，待后续实现自动消失功能
// interface ToastProps {
//   message: string;
//   type: 'success' | 'error' | 'info';
//   visible: boolean;
//   onDismiss?: () => void;
// }

// export function Toast({ message, type, visible, onDismiss }: ToastProps) {
//   if (!visible) return null;

//   const icons = {
//     success: '✅',
//     error: '❌',
//     info: 'ℹ️',
//   };

//   return (
//     <div className={`toast toast-${type}`}>
//       <span className="toast-icon">{icons[type]}</span>
//       <span className="toast-message">{message}</span>
//       {onDismiss && (
//         <button onClick={onDismiss} className="toast-dismiss">✕</button>
//       )}
//     </div>
//   );
// }
