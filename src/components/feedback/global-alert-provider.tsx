"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { App } from "antd";

type AlertVariant = "success" | "error" | "info";

type ShowAlertOptions = {
    title?: string;
    description: string;
    variant?: AlertVariant;
    durationMs?: number;
};

type GlobalAlertContextValue = {
    showAlert: (options: ShowAlertOptions) => void;
};

const GlobalAlertContext = createContext<GlobalAlertContextValue | null>(null);
const DEFAULT_DURATION_MS = 3200;

export function GlobalAlertProvider({ children }: { children: React.ReactNode }) {
    const { notification } = App.useApp();
    const showAlert = useCallback(({ title, description, variant = "info", durationMs = DEFAULT_DURATION_MS }: ShowAlertOptions) => {
        notification[variant]({
            key: "vietflood-feedback",
            title: title || description,
            description: title ? description : undefined,
            role: variant === "error" ? "alert" : "status",
            duration: durationMs / 1000,
            placement: "topRight",
            pauseOnHover: true,
        });
    }, [notification]);
    const value = useMemo(() => ({ showAlert }), [showAlert]);
    return <GlobalAlertContext.Provider value={value}>{children}</GlobalAlertContext.Provider>;
}

export function useGlobalAlert(): GlobalAlertContextValue {
    const context = useContext(GlobalAlertContext);

    if (!context) {
        throw new Error("useGlobalAlert phải được dùng bên trong GlobalAlertProvider.");
    }

    return context;
}