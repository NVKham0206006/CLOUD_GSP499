import { useEffect, useState } from 'react';
import { AlertTriangle, Copy, Plus, Search, Terminal, UserPlus, X } from 'lucide-react';
import { api, getInitials } from '../lib/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ['ADMIN', 'MANAGER', 'STAFF'];

export default function AdminPage({ currentUser, cloudMeta, onNotify, onAuthError }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Dynamic IAM Sync card state
  const [selectedEmail, setSelectedEmail] = useState('');
  const [iamTab, setIamTab] = useState('grant'); // 'grant' | 'revoke'

  // Confirm Offboard modal
  const [confirmOffboardUser, setConfirmOffboardUser] = useState(null);

  // Add user modal
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState('STAFF');
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Busy row states
  const [busyId, setBusyId] = useState(null);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getUsers();
      setUsers(res.users || []);
      if (!selectedEmail && res.users?.length > 0) {
        setSelectedEmail(res.users[0].email);
      }
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onAuthError(err);
      } else {
        setError(err.message || 'Không thể tải danh sách nhân sự.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (confirmOffboardUser && !busyId) setConfirmOffboardUser(null);
        else if (addOpen && !submitting) setAddOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [addOpen, submitting, confirmOffboardUser, busyId]);

  const executeToggleStatus = async (targetUser) => {
    setBusyId(targetUser.id);
    try {
      const res = await api.toggleUserStatus(targetUser.id);
      const updated = res.user;
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setSelectedEmail(updated.email);
      setIamTab(updated.status === 'ACTIVE' ? 'grant' : 'revoke');
      setConfirmOffboardUser(null);
      onNotify(
        updated.status === 'ACTIVE'
          ? `Đã kích hoạt lại quyền truy cập cho ${updated.name}.`
          : `Đã khóa (Offboard) tài khoản ${updated.name}.`
      );
    } catch (err) {
      onNotify(err.message || 'Không thể đổi trạng thái nhân sự.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = (targetUser) => {
    if (targetUser.status === 'ACTIVE') {
      setConfirmOffboardUser(targetUser);
    } else {
      executeToggleStatus(targetUser);
    }
  };

  const handleRoleChange = async (targetUser, newRole) => {
    setBusyId(targetUser.id);
    try {
      const res = await api.updateUserRole(targetUser.id, newRole);
      const updated = res.user;
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      onNotify(`Đã đổi vai trò của ${updated.name} thành ${updated.role}.`);
    } catch (err) {
      onNotify(err.message || 'Không thể cập nhật vai trò.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedDept = department.trim();
    const nextErrors = {};

    if (!trimmedName) nextErrors.name = 'Vui lòng nhập họ và tên nhân sự.';
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Định dạng email không hợp lệ (VD: nhanvien@novasme.vn).';
    }
    if (!trimmedDept) nextErrors.department = 'Vui lòng nhập tên phòng ban.';

    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await api.createUser({
        name: trimmedName,
        email: trimmedEmail,
        department: trimmedDept,
        role,
      });
      const created = res.user;
      setUsers((prev) => [...prev, created]);
      setSelectedEmail(created.email);
      setIamTab('grant');
      setAddOpen(false);
      setName('');
      setEmail('');
      setDepartment('');
      setRole('STAFF');
      setFormErrors({});
      onNotify(`Đã thêm nhân sự ${created.name} (${created.email}).`);
    } catch (err) {
      if (err.status === 409) {
        setFormErrors({ email: err.message });
      } else {
        onNotify(err.message || 'Không thể thêm nhân sự.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const serviceName = cloudMeta?.serviceName || 'user-auth-lab';
  const region = cloudMeta?.region || 'us-central1';
  const targetEmail = selectedEmail || users[0]?.email || 'an.nguyen@novasme.vn';
  const gcloudCommand =
    iamTab === 'grant'
      ? `gcloud iap web add-iam-policy-binding \\\n  --resource-type=cloud-run \\\n  --service=${serviceName} \\\n  --region=${region} \\\n  --member="user:${targetEmail}" \\\n  --role="roles/iap.httpsResourceAccessor"`
      : `gcloud iap web remove-iam-policy-binding \\\n  --resource-type=cloud-run \\\n  --service=${serviceName} \\\n  --region=${region} \\\n  --member="user:${targetEmail}" \\\n  --role="roles/iap.httpsResourceAccessor"`;

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredUsers = normalizedSearch
    ? users.filter(
        (u) =>
          u.name.toLowerCase().includes(normalizedSearch) ||
          u.email.toLowerCase().includes(normalizedSearch) ||
          u.department.toLowerCase().includes(normalizedSearch) ||
          u.role.toLowerCase().includes(normalizedSearch)
      )
    : users;

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(gcloudCommand);
      onNotify('Đã sao chép lệnh gcloud IAM vào clipboard.');
    } catch {
      onNotify('Không thể sao chép tự động, vui lòng bôi đen và copy.', 'error');
    }
  };

  if (loading && users.length === 0) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
        <div className="h-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] rounded-xl p-5 text-sm">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Quản trị nhân sự
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Khai báo bằng email công ty. Xác thực qua Google Cloud IAP, ứng dụng không lưu mật khẩu.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormErrors({});
            setAddOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#1D4ED8] hover:bg-[#1E40AF] text-white shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          Thêm nhân sự
        </button>
      </div>

      {/* Users Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên, email, phòng ban..."
              aria-label="Tìm kiếm nhân sự"
              className="w-full pl-9 pr-3 py-1.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-[#1D4ED8]"
            />
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Hiển thị {filteredUsers.length}/{users.length} nhân sự · Nhấn vào dòng để chọn lệnh <code className="font-mono">gcloud</code>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <th className="text-left font-semibold px-5 py-3">Nhân sự</th>
                <th className="text-left font-semibold px-5 py-3">Phòng ban</th>
                <th className="text-left font-semibold px-5 py-3">Vai trò</th>
                <th className="text-left font-semibold px-5 py-3">Trạng thái truy cập</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredUsers.map((u) => {
                const isActive = u.status === 'ACTIVE';
                const isSelf =
                  currentUser?.email &&
                  u.email.toLowerCase() === currentUser.email.toLowerCase();
                const isSelected = u.email === targetEmail;
                return (
                  <tr
                    key={u.id}
                    onClick={() => {
                      setSelectedEmail(u.email);
                      setIamTab(isActive ? 'grant' : 'revoke');
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50/70 dark:bg-blue-950/30'
                        : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950 text-[#1D4ED8] dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center justify-center font-semibold text-xs shrink-0">
                          {getInitials(u.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                            <span>{u.name}</span>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                Bạn
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            {u.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 dark:text-slate-300">
                      {u.department}
                    </td>
                    <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <select
                        aria-label={`Vai trò của ${u.name}`}
                        value={u.role}
                        disabled={busyId === u.id || isSelf}
                        title={isSelf ? 'Không thể tự thay đổi vai trò của tài khoản đang đăng nhập' : undefined}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isActive}
                          aria-label={`Đổi trạng thái truy cập của ${u.name}`}
                          disabled={busyId === u.id || isSelf}
                          title={isSelf ? 'Không thể tự khóa tài khoản quản trị đang đăng nhập' : undefined}
                          onClick={() => handleToggleStatus(u)}
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                            isActive
                              ? 'bg-[#047857]'
                              : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                              isActive ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                        <span
                          className={`text-xs font-semibold ${
                            isActive
                              ? 'text-[#047857] dark:text-emerald-400'
                              : 'text-[#BE123C] dark:text-rose-400'
                          }`}
                        >
                          {isActive ? 'Active' : 'Đã khóa (Offboard)'}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Card Đồng bộ quyền Google Cloud IAM (Động) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400" />
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
              Đồng bộ quyền Google Cloud IAM
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setIamTab('grant')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  iamTab === 'grant'
                    ? 'bg-white dark:bg-slate-900 text-[#1D4ED8] dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                Cấp quyền vào cổng IAP
              </button>
              <button
                type="button"
                onClick={() => setIamTab('revoke')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  iamTab === 'revoke'
                    ? 'bg-white dark:bg-slate-900 text-[#BE123C] dark:text-rose-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                Thu hồi quyền (Offboard)
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyCommand}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              Sao chép
            </button>
          </div>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Lệnh tự động cập nhật theo nhân sự vừa thao tác:{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {targetEmail}
            </span>
          </p>
          <pre className="bg-[#0F172A] text-[#86EFAC] rounded-xl p-4 text-xs font-mono leading-relaxed overflow-x-auto border border-slate-800">
            {gcloudCommand}
          </pre>
        </div>
      </section>

      {/* Modal: Xác nhận Offboard */}
      {confirmOffboardUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => !busyId && setConfirmOffboardUser(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#FECDD3] dark:border-rose-800 rounded-2xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FFF1F2] dark:bg-rose-950 text-[#BE123C] dark:text-rose-400 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Xác nhận khóa truy cập (Offboard)
              </h3>
            </div>
            <div className="px-6 py-5 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <p>
                Bạn có chắc chắn muốn thu hồi quyền truy cập của{' '}
                <strong className="text-slate-900 dark:text-white">{confirmOffboardUser.name}</strong>{' '}
                (<code className="font-mono text-xs">{confirmOffboardUser.email}</code>)?
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tài khoản sẽ bị chặn HTTP 403 ngay lập tức trên toàn bộ cổng SME_IAP.
              </p>
            </div>
            <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setConfirmOffboardUser(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => executeToggleStatus(confirmOffboardUser)}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-[#BE123C] hover:bg-rose-800 text-white disabled:opacity-50"
              >
                {busyId ? 'Đang khóa...' : 'Xác nhận khóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Thêm nhân sự */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => !submitting && setAddOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Thêm nhân sự mới
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="px-6 py-5 space-y-4">
              <div>
                <label
                  htmlFor="user-name"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Họ và tên
                </label>
                <input
                  id="user-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Đỗ Lan Anh"
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-[#1D4ED8]"
                />
                {formErrors.name && (
                  <p className="mt-1.5 text-xs font-medium text-[#BE123C] dark:text-rose-400">
                    {formErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="user-email"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Email công ty
                </label>
                <input
                  id="user-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="lananh.do@novasme.vn"
                  className="w-full px-3 py-2 rounded-lg text-sm font-mono bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-[#1D4ED8]"
                />
                {formErrors.email && (
                  <p className="mt-1.5 text-xs font-medium text-[#BE123C] dark:text-rose-400">
                    {formErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="user-dept"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Phòng ban
                </label>
                <input
                  id="user-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="VD: Vận hành / Tài chính - Kế toán"
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-[#1D4ED8]"
                />
                {formErrors.department && (
                  <p className="mt-1.5 text-xs font-medium text-[#BE123C] dark:text-rose-400">
                    {formErrors.department}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="user-role"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Vai trò nội bộ (RBAC)
                </label>
                <select
                  id="user-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-[#1D4ED8]"
                >
                  <option value="STAFF">STAFF</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-[#1D4ED8] hover:bg-[#1E40AF] text-white disabled:opacity-50"
                >
                  {submitting ? 'Đang lưu...' : 'Thêm nhân sự'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
