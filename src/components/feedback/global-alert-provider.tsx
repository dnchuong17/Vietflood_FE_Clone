"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "antd";

type AlertVariant = "success" | "error" | "info";

type ShowAlertOptions = {
    title?: string;
    description: string;
    variant?: AlertVariant;
    durationMs?: number;
};

type AlertState = {
    id: number;
    title?: string;
    description: string;
    variant: AlertVariant;
};

type GlobalAlertContextValue = {
    showAlert: (options: ShowAlertOptions) => void;
};

const GlobalAlertContext = createContext<GlobalAlertContextValue | null>(null);
const DEFAULT_DURATION_MS = 3200;

export function GlobalAlertProvider({ children }: { children: React.ReactNode }) {
    const [alert, setAlert] = useState<AlertState | null>(null);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearDismissTimer = useCallback(() => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
    }, []);

    const dismissAlert = useCallback(() => {
        clearDismissTimer();
        setAlert(null);
    }, [clearDismissTimer]);

    const showAlert = useCallback(
        ({ title, description, variant = "info", durationMs = DEFAULT_DURATION_MS }: ShowAlertOptions) => {
            clearDismissTimer();

            const nextAlert = {
                id: Date.now(),
                title,
                description,
                variant,
            };
            setAlert(nextAlert);

            timeoutRef.current = setTimeout(() => {
                setAlert(null);
                timeoutRef.current = null;
            }, durationMs);
        },
        [clearDismissTimer],
    );

    useEffect(() => {
        return () => {
            clearDismissTimer();
        };
    }, [clearDismissTimer]);

    const contextValue = useMemo(() => ({ showAlert }), [showAlert]);

    return (
        <GlobalAlertContext.Provider value={contextValue}>
            {children}

            <div
                role="status"
                aria-live="polite"
                className="pointer-events-none fixed right-4 z-[1100] w-[min(26rem,calc(100%-2rem))]"
                style={{ top: "max(1rem, env(safe-area-inset-top))" }}
            >
                {alert && (
                    <Alert
                        key={alert.id}
                        type={alert.variant}
                        title={alert.title || alert.description}
                        description={alert.title ? alert.description : undefined}
                        showIcon
                        aria-live="polite"
                        closable={{ "aria-label": "Đóng thông báo", onClose: dismissAlert }}
                        className="pointer-events-auto shadow-lg [overflow-wrap:anywhere]"
                    />
                )}
            </div>
        </GlobalAlertContext.Provider>
    );
}

export function useGlobalAlert(): GlobalAlertContextValue {
    const context = useContext(GlobalAlertContext);

    if (!context) {
        throw new Error("useGlobalAlert phải được dùng bên trong GlobalAlertProvider.");
    }

    return context;
}