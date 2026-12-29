"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  EyeIcon,
  EyeSlashIcon,
} from "@heroicons/react/24/outline";

import { useGlobalAlert } from "@/components/feedback/global-alert-provider";
import { LoadingBar } from "@/components/feedback/loading-bar";
import { Button } from "@/components/ui/button";
import { Form } from "antd";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getDefaultRouteForRole } from "@/features/app-shell/lib/tabs";
import { signIn } from "@/features/auth/api/sign-in";
import {
  getAuthIdentity,
  persistAuthTokens,
} from "@/features/auth/lib/auth-storage";
import { normalizeRole } from "@/features/auth/lib/roles";
import { useAuthFormStore } from "@/features/auth/store/auth-form-store";
const styles = {
  "form": "workspace-stack",
  "fields": "gap-4",
  "fieldGrid": "grid min-w-0 gap-4 sm:grid-cols-2",
  "inputShell": "flex min-w-0 items-center gap-1",
  "input": "min-w-0",
  "eyeButton": "grid shrink-0 place-items-center [&>svg]:size-5",
  "primaryButton": "mt-2 w-full",
  "buttonIcon": "[&>svg]:size-4",
  "switchRow": "text-center text-sm text-muted-foreground",
  "switchLink": "ml-1 font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring",
  "sectionLabel": "text-base font-semibold text-foreground",
  "sectionDivider": "h-px bg-border",
  "hint": "text-xs text-muted-foreground"
};

export function LoginForm() {
  const router = useRouter();
  const { showAlert } = useGlobalAlert();
  const login = useAuthFormStore((state) => state.login);
  const isSubmitting = useAuthFormStore((state) => state.isLoginSubmitting);
  const setLoginField = useAuthFormStore((state) => state.setLoginField);
  const setIsSubmitting = useAuthFormStore((state) => state.setLoginSubmitting);
  const resetLoginForm = useAuthFormStore((state) => state.resetLoginForm);
  const [showPassword, setShowPassword] = useState(false);

  const pending = useRef(false);
  useEffect(() => () => {
    pending.current = false;
    resetLoginForm();
  }, [resetLoginForm]);

  async function handleSubmit() {
    if (isSubmitting || pending.current) return;

    if (!login.loginName.trim() || !login.secret.trim()) {
      showAlert({
        title: "Thiếu thông tin",
        description: "Nhập đầy đủ tên đăng nhập và mật khẩu.",
        variant: "error",
      });
      return;
    }

    try {
      pending.current = true;
      setIsSubmitting(true);
      const tokens = await signIn({
        username: login.loginName.trim(),
        password: login.secret,
      });
      if (!pending.current) return;

      const role = normalizeRole(getAuthIdentity(tokens.accessToken)?.role);
      if (!role) throw new Error("Phiên đăng nhập không hợp lệ. Vui lòng thử lại.");
      persistAuthTokens(tokens);
      resetLoginForm();

      showAlert({
        title: "Đã đăng nhập",
        description: "Chào mừng bạn quay lại VietFlood.",
        variant: "success",
      });
      router.replace(getDefaultRouteForRole(role));
    } catch (error) {
      if (!pending.current) return;
      showAlert({
        title: "Đăng nhập thất bại",
        description:
          error instanceof Error
            ? error.message
            : "Không thể đăng nhập. Vui lòng thử lại.",
        variant: "error",
      });
    } finally {
      if (pending.current) setIsSubmitting(false);
      pending.current = false;
    }
  }

  return (
    <Form layout="vertical" className={styles.form} onFinish={handleSubmit}>
      <FieldGroup className={styles.fields}>
        <Form.Item className="mb-0 min-w-0" htmlFor="login-username" label={<> Tên đăng nhập</>} required>
          <div className={styles.inputShell}>
            <Input
              className={styles.input}
              id="login-username"
              name="username"
              type="text"
              autoComplete="username"
              placeholder="Nhập tên đăng nhập"
              value={login.loginName}
              onChange={(event) => setLoginField("loginName", event.target.value)}
              required
            />
          </div>
        </Form.Item>

        <Form.Item className="mb-0 min-w-0" htmlFor="login-password" label={<> Mật khẩu</>} required>
          <div className={styles.inputShell}>
            <Input
              className={styles.input}
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              value={login.secret}
              onChange={(event) => setLoginField("secret", event.target.value)}
              required
            />
            <Button variant="ghost" size="icon" type="button" className={styles.eyeButton} onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} aria-pressed={showPassword}>
              {showPassword ? <EyeSlashIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
            </Button>
          </div>
        </Form.Item>

        <Button type="submit" className={styles.primaryButton} disabled={isSubmitting}>
          <span>{isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}</span>
          <span className={styles.buttonIcon}><ArrowRightIcon aria-hidden="true" /></span>
        </Button>

        {isSubmitting ? (
          <LoadingBar
            title="Đang đăng nhập..."
            description="Đang xác thực tài khoản và mở không gian làm việc."
          />
        ) : null}

        <p className={styles.switchRow}>
          Cần tài khoản người dân?{" "}
          <Link href="/dang-ky" className={styles.switchLink}>Tạo tài khoản</Link>
        </p>
      </FieldGroup>
    </Form>
  );
}
