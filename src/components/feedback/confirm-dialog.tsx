"use client";

import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import {
    CheckIcon,
    ExclamationTriangleIcon,
    XMarkIcon,
} from "@heroicons/react/24/solid";

import { Button } from "@/components/ui/button";
import { LoadingBar } from "@/components/feedback/loading-bar";
import { Modal, Typography } from "antd";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

type ConfirmDialogProps = {
    isOpen: boolean;
    title: string;
    description: ReactNode;
    onConfirm: () => void;
    onCancel: () => void;
    confirmLabel?: string;
    cancelLabel?: string;
    isConfirming?: boolean;
    danger?: boolean;
};

export function ConfirmDialog({
    isOpen,
    title,
    description,
    onConfirm,
    onCancel,
    confirmLabel = "Xác nhận",
    cancelLabel = "Hủy",
    isConfirming = false,
    danger = false,
}: ConfirmDialogProps) {
    const titleId = useId();
    const descriptionId = useId();
    const hydrated = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
    const cancelButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!isOpen || !hydrated) return;
        const frame = requestAnimationFrame(() => {
            const cancel = cancelButtonRef.current;
            const target = cancel?.disabled ? cancel.closest<HTMLElement>('[role="alertdialog"]') : cancel;
            target?.focus({ preventScroll: true });
        });
        // Keep Tab on actionable content instead of the portal's external sentinels.
        const containTab = (event: KeyboardEvent) => {
            if (event.key !== "Tab") return;
            const panel = cancelButtonRef.current?.closest<HTMLElement>('[role="alertdialog"]');
            if (!panel || panel.getClientRects().length === 0) return;
            const controls = Array.from(panel.querySelectorAll<HTMLElement>(
                'button:enabled, a[href], input:enabled, textarea:enabled, select:enabled, [tabindex="0"]:not([aria-hidden])',
            )).filter(node => node.tabIndex >= 0 && node.getClientRects().length && !node.matches('[data-sentinel]'));
            const index = controls.findIndex(node => node === document.activeElement);
            event.preventDefault();
            event.stopPropagation();
            if (!controls.length) return panel.focus();
            const next = index < 0 ? (event.shiftKey ? controls.length - 1 : 0)
                : (index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
            controls[next].focus();
        };
        document.addEventListener("keydown", containTab, true);
        return () => {
            document.removeEventListener("keydown", containTab, true);
            cancelAnimationFrame(frame);
        };
    }, [isOpen, hydrated]);

    const accentTextClass = danger ? "text-destructive" : "text-primary";
    const attributes = {
        role: "alertdialog",
        "aria-modal": "true",
        "aria-labelledby": titleId,
        "aria-describedby": descriptionId,
        "aria-busy": isConfirming ? "true" : "false",
    } as const;
    const content = (
        <>
            <p className={`text-xs font-semibold uppercase tracking-[0.08em] ${accentTextClass}`}>
                <span className="inline-flex items-center gap-1.5">
                    <ExclamationTriangleIcon className="size-4" aria-hidden="true" />
                    Xác nhận hành động
                </span>
            </p>
            <Typography.Title level={4} id={titleId} className="mt-2 mb-0">{title}</Typography.Title>
            <div id={descriptionId} className="mt-2 text-sm leading-6 text-muted-foreground">{description}</div>

            {isConfirming ? (
                <LoadingBar
                    title="Đang xử lý..."
                    description="Vui lòng chờ trong khi hệ thống hoàn tất thao tác."
                    className="mt-4"
                />
            ) : null}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t pt-4">
                <Button
                    ref={cancelButtonRef}
                    type="button"
                    variant="outline"
                    onClick={onCancel}
                    disabled={isConfirming}
                >
                    <XMarkIcon className="mr-1.5 inline size-4 align-[-0.125em]" aria-hidden="true" />
                    {cancelLabel}
                </Button>
                <Button
                    type="button"
                    variant={danger ? "destructive" : "default"}
                    onClick={onConfirm}
                    disabled={isConfirming}
                >
                    <CheckIcon className="mr-1.5 inline size-4 align-[-0.125em]" aria-hidden="true" />
                    {isConfirming ? "Đang xử lý..." : confirmLabel}
                </Button>
            </div>
        </>
    );

    // Ant portals only mount on the client. Keep initially open content accessible during SSR.
    if (!hydrated) return isOpen ? <div {...attributes}>{content}</div> : null;

    return (
        <Modal
            open={isOpen}
            centered
            width={448}
            footer={null}
            closable={false}
            keyboard={!isConfirming}
            mask={{ closable: !isConfirming }}
            onCancel={() => { if (!isConfirming) onCancel(); }}
            destroyOnHidden
            styles={{ body: { maxHeight: "calc(100dvh - 6rem)", overflowY: "auto" } }}
        >
            <div ref={(node) => {
                // Ant fixes the panel role to dialog. Upgrade that panel rather than nesting dialogs.
                const panel = node?.closest('[aria-modal="true"]');
                if (!panel) return;
                for (const [key, value] of Object.entries(attributes)) panel.setAttribute(key, value);
            }}>
                {content}
            </div>
        </Modal>
    );
}