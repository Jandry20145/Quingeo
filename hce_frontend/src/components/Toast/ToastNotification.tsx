// src/components/Toast/ToastNotification.tsx
// Sistema de notificaciones toast para feedback del usuario

import { useCallback, useEffect, useState } from 'react';
import './ToastNotification.css';

export type ToastType = 'info' | 'success' | 'warning' | 'error';

export interface Toast {
    id: string;
    type: ToastType;
    message: string;
    duration?: number; // ms, undefined = no auto-dismiss
}

interface ToastNotificationProps {
    toast: Toast;
    onDismiss: (id: string) => void;
}

export function ToastNotification({ toast, onDismiss }: ToastNotificationProps) {
    const [isExiting, setIsExiting] = useState(false);

    const handleDismiss = useCallback(() => {
        setIsExiting(true);
        setTimeout(() => onDismiss(toast.id), 300);
    }, [onDismiss, toast.id]);

    useEffect(() => {
        if (toast.duration) {
            const timer = setTimeout(handleDismiss, toast.duration);
            return () => clearTimeout(timer);
        }
    }, [toast.duration, handleDismiss]);

    const iconMap = {
        info: 'bi-info-circle-fill',
        success: 'bi-check-circle-fill',
        warning: 'bi-exclamation-triangle-fill',
        error: 'bi-x-circle-fill'
    };

    return (
        <div role={toast.type === 'error' ? 'alert' : 'status'} className={`toast-notification toast-${toast.type} ${isExiting ? 'toast-exit' : 'toast-enter'}`}>
            <div className="toast-content">
                <i className={`bi ${iconMap[toast.type]} toast-icon`} aria-hidden="true"></i>
                <span className="toast-message">{toast.message}</span>
            </div>
            <button type="button" className="toast-close" aria-label="Cerrar aviso" onClick={handleDismiss}>
                <i className="bi bi-x" aria-hidden="true"></i>
            </button>
        </div>
    );
}
