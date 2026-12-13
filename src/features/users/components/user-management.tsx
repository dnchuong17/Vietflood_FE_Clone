"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DocumentTextIcon as DocumentText,
  ArrowPathIcon as RefreshCw,
  CheckBadgeIcon as UserCheck,
  CheckIcon as Save,
  ClockIcon as Clock,
  MagnifyingGlassIcon as Search,
  ShieldCheckIcon as ShieldCheck,
  TrashIcon as Trash2,
  UserIcon as UserRound,
  UsersIcon as Users,
} from "@heroicons/react/24/solid";

import { useGlobalAlert } from "@/components/feedback/global-alert-provider";
import { LoadingBar } from "@/components/feedback/loading-bar";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  APP_ROLES,
  canDeleteUsers,
  getUserRoleLabel,
  normalizeRole,
} from "@/features/auth/lib/roles";
import { useAuthIdentity } from "@/features/auth/lib/use-auth-identity";
import {
  listReports,
  type ReportStatus,
} from "@/features/reports/api/reports";
import {
  buildReportAddress,
  normalizeReportStatus,
} from "@/features/reports/lib/report-detail";
import { getReportStatusLabel } from "@/features/reports/lib/status";
import { filterReportsByUserId } from "@/features/reports/lib/user-reports";
import {
  deleteUser,
  listUsers,
  updateUser,
  type ManagedUser,
  type UserUpdateValues,
} from "@/features/users/api/users";
import {
  buildUserProfileUpdatePayload,
  buildUserRoleAssignmentPayload,
} from "@/features/users/lib/rbac";
import {
  buildUsersOverviewSummary,
  formatUsersLastSyncedAt,
  toOverviewUserRole,
} from "@/features/users/lib/overview";
import { useUsersStore } from "@/features/users/store/users-store";
import { VietnamAddressPicker } from "@/features/location/components/vietnam-address-picker";
import { cn } from "@/lib/utils";

function displayName(user: ManagedUser): string {
  const name = [user.first_name, user.middle_name, user.last_name]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean)
    .join(" ");
  return name || user.username || `Người dùng #${user.id ?? "-"}`;
}

function isSameUser(user: ManagedUser, username?: string): boolean {
  return Boolean(user.username && username && user.username === username);
}

function reportStatusBadgeVariant(status: ReportStatus): BadgeProps["variant"] {
  switch (status) {
    case "resolved":
      return "success";
    case "verified":
      return "warning";
    case "rejected":
      return "critical";
    default:
      return "secondary";
  }
}

export function UserManagement() {
  const { showAlert } = useGlobalAlert();
  const addressPickerRef = useRef<HTMLDivElement>(null);
  const identity = useAuthIdentity();
  const role = normalizeRole(identity?.role);
  const canDelete = canDeleteUsers(role);
  const [userToDelete, setUserToDelete] = useState<ManagedUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const users = useUsersStore((state) => state.users);
  const query = useUsersStore((state) => state.query);
  const roleFilter = useUsersStore((state) => state.roleFilter);
  const selectedUser = useUsersStore((state) => state.selectedUser);
  const form = useUsersStore((state) => state.form);
  const lastSyncedAt = useUsersStore((state) => state.lastSyncedAt);
  const isLoading = useUsersStore((state) => state.isLoading);
  const isSaving = useUsersStore((state) => state.isSaving);
  const isSavingRole = useUsersStore((state) => state.isSavingRole);
  const selectedUserReports = useUsersStore(
    (state) => state.selectedUserReports,
  );
  const isLoadingSelectedUserReports = useUsersStore(
    (state) => state.isLoadingSelectedUserReports,
  );
  const selectedUserReportsError = useUsersStore(
    (state) => state.selectedUserReportsError,
  );
  const setUsers = useUsersStore((state) => state.setUsers);
  const setQuery = useUsersStore((state) => state.setQuery);
  const setRoleFilter = useUsersStore((state) => state.setRoleFilter);
  const selectUser = useUsersStore((state) => state.selectUser);
  const setLastSyncedAt = useUsersStore((state) => state.setLastSyncedAt);
  const setField = useUsersStore((state) => state.setField);
  const setLoading = useUsersStore((state) => state.setLoading);
  const setSaving = useUsersStore((state) => state.setSaving);
  const setSavingRole = useUsersStore((state) => state.setSavingRole);
  const setSelectedUserReports = useUsersStore(
    (state) => state.setSelectedUserReports,
  );
  const setLoadingSelectedUserReports = useUsersStore(
    (state) => state.setLoadingSelectedUserReports,
  );
  const setSelectedUserReportsError = useUsersStore(
    (state) => state.setSelectedUserReportsError,
  );

  async function loadUsers() {
    try {
      setLoading(true);
      const loadedUsers = await listUsers();
      setUsers(loadedUsers);
      setLastSyncedAt(new Date().toISOString());
    } catch (error) {
      showAlert({
        title: "Không thể tải người dùng",
        description:
          error instanceof Error ? error.message : "Không thể tải danh sách người dùng.",
        variant: "error",
      });
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSelectedUserReports = useCallback(
    async (user: ManagedUser | null = selectedUser) => {
      if (!user?.id || !role) {
        return;
      }

      try {
        setLoadingSelectedUserReports(true);
        setSelectedUserReportsError(null);
        const reports = await listReports(role);
        setSelectedUserReports(filterReportsByUserId(reports, user.id));
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Không thể tải báo cáo của người dùng.";
        setSelectedUserReports([]);
        setSelectedUserReportsError(message);
        showAlert({
          title: "Không thể tải báo cáo",
          description: message,
          variant: "error",
        });
      } finally {
        setLoadingSelectedUserReports(false);
      }
    },
    [
      role,
      selectedUser,
      setLoadingSelectedUserReports,
      setSelectedUserReports,
      setSelectedUserReportsError,
      showAlert,
    ],
  );

  useEffect(() => {
    if (!selectedUser?.id) {
      return;
    }

    void loadSelectedUserReports(selectedUser);
  }, [loadSelectedUserReports, selectedUser]);

  const filteredUsers = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return users.filter((user) => {
      const userRole = toOverviewUserRole(user.role);
      if (roleFilter !== "all" && userRole !== roleFilter) {
        return false;
      }
      if (!keyword) {
        return true;
      }
      return [
        user.id,
        user.username,
        user.email,
        user.phone,
        displayName(user),
        userRole,
        user.province,
        user.ward,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword);
    });
  }, [query, roleFilter, users]);

  const overviewSummary = useMemo(
    () => buildUsersOverviewSummary(users, filteredUsers.length),
    [filteredUsers.length, users],
  );

  function updateField<T extends keyof UserUpdateValues>(
    field: T,
    value: UserUpdateValues[T],
  ) {
    setField(field, value);
  }

  async function handleSave() {
    if (!selectedUser?.id) {
      return;
    }
    // This panel is not a native form: explicitly reject uncommitted picker
    // searches before sending the previously saved address by mistake.
    const addressInputs = addressPickerRef.current?.querySelectorAll("input");
    if (addressInputs && Array.from(addressInputs).some((input) => !input.reportValidity())) {
      return;
    }

    try {
      setSaving(true);
      const payload = buildUserProfileUpdatePayload(form);
      await updateUser(selectedUser.id, payload);
      showAlert({
        title: "Đã cập nhật người dùng",
        description: "Các thay đổi hồ sơ người dùng đã được lưu.",
        variant: "success",
      });
      selectUser(null);
      await loadUsers();
    } catch (error) {
      showAlert({
        title: "Cập nhật thất bại",
        description:
          error instanceof Error ? error.message : "Không thể cập nhật người dùng.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleAssignRole() {
    if (!selectedUser?.id) {
      return;
    }

    const payload = buildUserRoleAssignmentPayload({
      actorRole: role,
      currentUserId: isSameUser(selectedUser, identity?.username)
        ? selectedUser.id
        : undefined,
      targetUserId: selectedUser.id,
      nextRole: form.role,
    });

    if (!payload) {
      showAlert({
        title: "Vai trò chưa đổi",
        description: "Chỉ quản trị viên mới có thể gán vai trò cho người dùng khác.",
        variant: "info",
      });
      return;
    }

    try {
      setSavingRole(true);
      await updateUser(selectedUser.id, payload);
      showAlert({
        title: "Đã gán vai trò",
        description: `Vai trò người dùng đã được cập nhật thành ${getUserRoleLabel(payload.role)}.`,
        variant: "success",
      });
      await loadUsers();
      selectUser({ ...selectedUser, role: payload.role });
    } catch (error) {
      showAlert({
        title: "Cập nhật vai trò thất bại",
        description:
          error instanceof Error ? error.message : "Không thể cập nhật vai trò người dùng.",
        variant: "error",
      });
    } finally {
      setSavingRole(false);
    }
  }

  async function handleDelete() {
    if (!canDelete || !userToDelete?.id || isDeleting) return;

    setIsDeleting(true);
    try {
      await deleteUser(userToDelete.id);
      showAlert({
        title: "Đã xoá người dùng",
        description: "Tài khoản đã được xoá.",
        variant: "success",
      });
      selectUser(null);
      await loadUsers();
    } catch (error) {
      showAlert({
        title: "Xoá thất bại",
        description:
          error instanceof Error ? error.message : "Không thể xoá người dùng.",
        variant: "error",
      });
    } finally {
      setIsDeleting(false);
      setUserToDelete(null);
    }
  }

  return (
    <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_24rem]">
      <ConfirmDialog
        isOpen={!!userToDelete}
        title={userToDelete ? `Xoá ${displayName(userToDelete)}?` : "Xoá người dùng?"}
        description="Tài khoản này sẽ bị xoá."
        confirmLabel="Xoá"
        danger
        isConfirming={isDeleting}
        onCancel={() => setUserToDelete(null)}
        onConfirm={() => void handleDelete()}
      />
      <div className="workspace-stack min-w-0">
        <Card>
          <CardContent className="flex flex-col gap-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Danh bạ điều hành
                </p>
                <h2 className="text-base font-semibold text-card-foreground">
                  Tổng quan người dùng
                </h2>
              </div>
              <Badge variant="secondary" className="gap-1.5">
                <Clock aria-hidden="true" />
                Đồng bộ {formatUsersLastSyncedAt(lastSyncedAt, "chưa đồng bộ")}
              </Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                {
                  label: "Tổng người dùng",
                  value: overviewSummary.total,
                  icon: Users,
                },
                {
                  label: "Đang hiển thị",
                  value: overviewSummary.filtered,
                  icon: UserCheck,
                },
                {
                  label: getUserRoleLabel("citizen"),
                  value: overviewSummary.citizen,
                  icon: UserRound,
                },
                {
                  label: getUserRoleLabel("relief"),
                  value: overviewSummary.relief,
                  icon: ShieldCheck,
                },
                {
                  label: getUserRoleLabel("admin"),
                  value: overviewSummary.admin,
                  icon: ShieldCheck,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="rounded-md border bg-muted/40 p-3"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                      <Icon aria-hidden="true" />
                      <span>{item.label}</span>
                    </div>
                    <p className="mt-2 text-2xl font-bold text-card-foreground">
                      {item.value}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="workspace-toolbar grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-end">
            <Field>
              <FieldLabel htmlFor="user-search">Tìm người dùng</FieldLabel>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="user-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Tên, tên đăng nhập, thư điện tử, số điện thoại"
                  className="pl-9"
                />
              </div>
            </Field>
            <Field>
              <FieldLabel htmlFor="user-role-filter">Vai trò</FieldLabel>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger id="user-role-filter" className="w-full md:w-48">
                  <SelectValue placeholder="Tất cả vai trò" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">Tất cả vai trò</SelectItem>
                    {APP_ROLES.map((item) => (
                      <SelectItem key={item} value={item}>
                        {getUserRoleLabel(item)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadUsers()}
            >
              <RefreshCw data-icon="inline-start" aria-hidden="true" />
              Làm mới
            </Button>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_6rem] border-b border-border bg-muted px-3 py-2 text-xs font-bold uppercase tracking-[0.08em] text-muted-foreground md:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)_8rem]">
            <span>Mã</span>
            <span className="inline-flex items-center gap-1.5">
              <UserRound className="size-3.5" aria-hidden="true" />
              Người dùng
            </span>
            <span className="hidden md:block">Liên hệ</span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Vai trò
            </span>
          </div>
          {isLoading ? (
            <LoadingBar
              title="Đang tải người dùng..."
              description="Cập nhật danh sách tài khoản và vai trò mới nhất."
              className="m-3"
            />
          ) : null}
          {!isLoading &&
            filteredUsers.map((user) => {
              const userRole = toOverviewUserRole(user.role);
              return (
                <Button
                  variant="ghost"
                  key={user.id ?? user.username}
                  type="button"
                  onClick={() => selectUser(user)}
                  className={cn(
                    "grid h-auto w-full items-start whitespace-normal rounded-none text-foreground font-normal grid-cols-[2.5rem_minmax(0,1fr)_6rem] gap-2 border-b border-border px-3 py-3 text-left text-sm transition last:border-b-0 hover:bg-accent md:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)_8rem]",
                    selectedUser?.id === user.id && "bg-accent",
                  )}
                >
                  <span className="font-semibold text-muted-foreground">
                    {user.id ?? "-"}
                  </span>
                  <span>
                    <span className="block break-words font-semibold text-foreground">
                      {displayName(user)}
                    </span>
                    <span className="text-muted-foreground">@{user.username}</span>
                  </span>
                  <span className="hidden text-muted-foreground md:block">
                    {user.email ?? "-"}
                    <br />
                    {user.phone ?? "-"}
                  </span>
                  <span>
                    <Badge variant="secondary" className="gap-1.5">
                      <ShieldCheck className="size-3.5" aria-hidden="true" />
                      {getUserRoleLabel(userRole)}
                    </Badge>
                  </span>
                </Button>
              );
            })}
          {!isLoading && filteredUsers.length === 0 ? (
            <div className="grid place-items-center gap-2 p-6 text-center text-sm text-muted-foreground">
              <Users className="size-9 text-primary" aria-hidden="true" />
              <span>Không tìm thấy người dùng phù hợp với bộ lọc hiện tại.</span>
            </div>
          ) : null}
        </Card>
      </div>

      <Card>
        <CardContent className="p-4">
        {selectedUser ? (
          <div className="workspace-stack min-w-0">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Chỉnh sửa người dùng
              </p>
              <h2 className="text-base font-semibold text-card-foreground">
                {displayName(selectedUser)}
              </h2>
            </div>

            <FieldGroup className="gap-3">
              {[
                ["first_name", "Tên"],
                ["middle_name", "Tên đệm"],
                ["last_name", "Họ"],
                ["email", "Địa chỉ thư điện tử"],
                ["phone", "Số điện thoại"],
              ].map(([field, label]) => (
                <Field key={field}>
                  <FieldLabel>{label}</FieldLabel>
                  <Input
                    value={String(form[field as keyof UserUpdateValues] ?? "")}
                    onChange={(event) =>
                      updateField(
                        field as keyof UserUpdateValues,
                        event.target.value as never,
                      )
                    }
                  />
                </Field>
              ))}
              <div ref={addressPickerRef}>
                <VietnamAddressPicker
                  key={selectedUser.id ?? selectedUser.username}
                  idPrefix="user-address"
                  value={{ province: form.province ?? "", ward: form.ward ?? "" }}
                  onChange={(next) =>
                    useUsersStore.setState((state) => ({
                      form: { ...state.form, ...next },
                    }))
                  }
                  disabled={isSaving || isSavingRole}
                />
              </div>
              <Field>
                <FieldLabel>Địa chỉ</FieldLabel>
                <Input
                  value={form.address_line ?? ""}
                  onChange={(event) => updateField("address_line", event.target.value)}
                />
              </Field>
            </FieldGroup>

            {role === "admin" ? (
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                <div className="mb-3 flex items-center gap-2">
                  <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold text-foreground">Phân quyền</p>
                    <p className="text-xs text-muted-foreground">
                      Gán một vai trò từ máy chủ: người dân, đội cứu trợ hoặc quản trị viên.
                    </p>
                  </div>
                </div>

                <Field>
                  <FieldLabel>Vai trò được gán</FieldLabel>
                  <Select
                    value={form.role ?? "citizen"}
                    disabled={isSameUser(selectedUser, identity?.username) || isSavingRole}
                    onValueChange={(value) =>
                      updateField("role", normalizeRole(value) ?? "citizen")
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {APP_ROLES.map((item) => (
                          <SelectItem key={item} value={item}>
                            {getUserRoleLabel(item)}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                {isSameUser(selectedUser, identity?.username) ? (
                  <p className="mt-2 text-xs text-warning">
                    Bạn không thể đổi vai trò quản trị của chính mình từ màn hình này.
                  </p>
                ) : null}

                <Button
                  type="button"
                  onClick={() => void handleAssignRole()}
                  disabled={isSameUser(selectedUser, identity?.username) || isSavingRole}
                  className="mt-3"
                >
                  <ShieldCheck data-icon="inline-start" aria-hidden="true" />
                  {isSavingRole ? "Đang gán..." : "Gán vai trò"}
                </Button>
              </div>
            ) : (
              <div className="rounded-lg border border-border bg-muted p-3 text-sm text-muted-foreground">
                Vai trò hiện tại:{" "}
                <span className="font-bold text-foreground">
                  {getUserRoleLabel(normalizeRole(selectedUser.role) ?? "citizen")}
                </span>
                . Chỉ quản trị viên mới có thể gán vai trò.
              </div>
            )}

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button
                type="button"
                onClick={() => void handleSave()}
                disabled={isSaving}
              >
                <Save data-icon="inline-start" aria-hidden="true" />
                Lưu
              </Button>
              {canDelete ? (
                <Button
                  type="button"
                  onClick={() => setUserToDelete(selectedUser)}
                  disabled={!selectedUser.id || isDeleting}
                  variant="destructive"
                >
                  <Trash2 data-icon="inline-start" aria-hidden="true" />
                  Xoá
                </Button>
              ) : null}
            </div>

            <div className="rounded-lg border bg-muted/30 p-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <DocumentText className="mt-0.5 size-4 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      Báo cáo của người dùng
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Xem nhanh các báo cáo liên quan để điều phối hoặc kiểm tra lịch sử.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void loadSelectedUserReports(selectedUser)}
                  disabled={isLoadingSelectedUserReports}
                >
                  <RefreshCw data-icon="inline-start" aria-hidden="true" />
                  Làm mới
                </Button>
              </div>

              {isLoadingSelectedUserReports ? (
                <LoadingBar
                  title="Đang tải báo cáo..."
                  description="Đang lấy các báo cáo liên quan đến người dùng này."
                  className="mt-3"
                />
              ) : selectedUserReportsError ? (
                <p className="mt-3 rounded-md border border-critical/25 bg-critical/10 p-3 text-sm text-critical">
                  {selectedUserReportsError}
                </p>
              ) : selectedUserReports.length > 0 ? (
                <div className="mt-3 flex flex-col gap-2">
                  {selectedUserReports.map((report, index) => {
                    const status = normalizeReportStatus(report.status);
                    const address = buildReportAddress(report);
                    const reportContent = (
                      <>
                        <span className="flex items-start justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                            <DocumentText className="size-4 text-primary" aria-hidden="true" />
                            Báo cáo #{report.id ?? "chưa có mã"}
                          </span>
                          <Badge variant={reportStatusBadgeVariant(status)}>
                            {getReportStatusLabel(status)}
                          </Badge>
                        </span>
                        <span className="mt-1 block line-clamp-2 text-muted-foreground">
                          {report.description || "Chưa có mô tả."}
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {address || "Chưa có vị trí."}
                        </span>
                      </>
                    );

                    return report.id ? (
                      <Link
                        key={report.id}
                        href={`/bao-cao/${report.id}`}
                        className="rounded-md border bg-background px-3 py-2 text-sm transition hover:bg-accent"
                      >
                        {reportContent}
                      </Link>
                    ) : (
                      <div
                        key={`${report.description ?? "report"}-${index}`}
                        className="rounded-md border bg-background px-3 py-2 text-sm"
                      >
                        {reportContent}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-3 grid place-items-center gap-2 rounded-md border border-dashed p-3 text-center text-sm text-muted-foreground">
                  <DocumentText className="size-8 text-primary" aria-hidden="true" />
                  <span>Người dùng này chưa có báo cáo nào trong dữ liệu hiện tại.</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid min-h-64 place-items-center gap-3 text-center text-sm text-muted-foreground">
            <Users className="size-10 text-primary" aria-hidden="true" />
            <span>Chọn một người dùng để xem hoặc chỉnh sửa chi tiết.</span>
          </div>
        )}
        </CardContent>
      </Card>
    </div>
  );
}
