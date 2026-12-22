// src/components/Toast/ToastNotification.tsx
// Sistema de notificaciones toast para feedback del usuario

import { useCallback, useEffect, useState } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import './ToastNotification.css';

const ICONOS = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleAlert };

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
        setTimeout(() => onDismiss(toast.id), 200);
    }, [onDismiss, toast.id]);

    useEffect(() => {
        if (toast.duration) {
            const timer = setTimeout(handleDismiss, toast.duration);
            return () => clearTimeout(timer);
        }
    }, [toast.duration, handleDismiss]);

    const Icono = ICONOS[toast.type];

    return (
        <div role={toast.type === 'error' ? 'alert' : 'status'} className={`toast-notification toast-${toast.type} ${isExiting ? 'toast-exit' : ''}`}>
            <div className="toast-content">
                <Icono size={18} className="toast-icon" aria-hidden="true" />
                <span className="toast-message">{toast.message}</span>
            </div>
            <button type="button" className="toast-close" aria-label="Cerrar aviso" onClick={handleDismiss}>
                <X size={16} aria-hidden="true" />
            </button>
        </div>
    );
}
