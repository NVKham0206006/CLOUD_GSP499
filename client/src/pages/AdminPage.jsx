import { useEffect, useState } from 'react';
import { AlertTriangle, Plus, Search, X } from 'lucide-react';
import { api, getInitials } from '../lib/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ['ADMIN', 'MANAGER', 'STAFF'];

export default function AdminPage({ currentUser, onNotify, onAuthError }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [confirmOffboardUser, setConfirmOffboardUser] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState('STAFF');
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getUsers();
      setUsers(res.users || []);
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
      setConfirmOffboardUser(null);
      onNotify(
        updated.status === 'ACTIVE'
          ? `Đã mở khóa ${updated.name}.`
          : `Đã khóa tài khoản ${updated.name}.`
      );
    } catch (err) {
      onNotify(err.message || 'Không thể đổi trạng thái.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = (targetUser) => {
    if (targetUser.status === 'ACTIVE') setConfirmOffboardUser(targetUser);
    else executeToggleStatus(targetUser);
  };

  const handleRoleChange = async (targetUser, newRole) => {
    setBusyId(targetUser.id);
    try {
      const res = await api.updateUserRole(targetUser.id, newRole);
      const updated = res.user;
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      onNotify(`Đã đổi vai trò ${updated.name} -> ${updated.role}.`);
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

    if (!trimmedName) nextErrors.name = 'Nhập họ tên.';
    if (!EMAIL_REGEX.test(trimmedEmail)) nextErrors.email = 'Email không hợp lệ.';
    if (!trimmedDept) nextErrors.department = 'Nhập phòng ban.';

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
      setAddOpen(false);
      setName('');
      setEmail('');
      setDepartment('');
      setRole('STAFF');
      setFormErrors({});
      onNotify(`Đã thêm ${created.name}.`);
    } catch (err) {
      if (err.status === 409) setFormErrors({ email: err.message });
      else onNotify(err.message || 'Không thể thêm nhân sự.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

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

  if (loading && users.length === 0) {
    return <div className="h-64 bg-white border border-slate-200/80 rounded-xl animate-pulse" />;
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 text-sm">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">Nhân sự</h2>
        <button
          type="button"
          onClick={() => {
            setFormErrors({});
            setAddOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          Thêm nhân sự
        </button>
      </div>

      <section className="bg-white border border-slate-200/80 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên, email, phòng ban..."
              aria-label="Tìm kiếm nhân sự"
              className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>
          <span className="text-xs text-slate-500">{filteredUsers.length} nhân sự</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 border-b border-slate-200/80 text-xs">
                <th className="text-left font-semibold px-5 py-2.5">Nhân sự</th>
                <th className="text-left font-semibold px-5 py-2.5">Phòng ban</th>
                <th className="text-left font-semibold px-5 py-2.5">Vai trò</th>
                <th className="text-left font-semibold px-5 py-2.5">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {filteredUsers.map((u) => {
                const isActive = u.status === 'ACTIVE';
                const isSelf =
                  currentUser?.email && u.email.toLowerCase() === currentUser.email.toLowerCase();
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-semibold text-xs shrink-0">
                          {getInitials(u.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-medium text-slate-900">
                            <span>{u.name}</span>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700">
                                Bạn
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-mono text-slate-500">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-700 whitespace-nowrap">{u.department}</td>
                    <td className="px-5 py-3">
                      <select
                        aria-label={`Vai trò của ${u.name}`}
                        value={u.role}
                        disabled={busyId === u.id || isSelf}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        className="px-2 py-1 rounded-lg text-xs font-semibold border border-slate-200 bg-white text-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isActive}
                          aria-label={`Đổi trạng thái của ${u.name}`}
                          disabled={busyId === u.id || isSelf}
                          onClick={() => handleToggleStatus(u)}
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                            isActive ? 'bg-emerald-600' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                              isActive ? 'translate-x-4.5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                        <span
                          className={`text-xs font-semibold ${
                            isActive ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isActive ? 'Active' : 'Đã khóa'}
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

      {/* Modal: Xác nhận khóa */}
      {confirmOffboardUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
          onClick={() => !busyId && setConfirmOffboardUser(null)}
        >
          <div
            className="w-full max-w-sm bg-white border border-rose-200 rounded-xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200/80 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <h3 className="text-sm font-semibold text-slate-900">Xác nhận khóa tài khoản</h3>
            </div>
            <div className="px-5 py-4 text-sm text-slate-600">
              Khóa quyền truy cập của <strong className="text-slate-900">{confirmOffboardUser.name}</strong> (
              <code className="font-mono text-xs">{confirmOffboardUser.email}</code>)?
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200/80 flex justify-end gap-2">
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setConfirmOffboardUser(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => executeToggleStatus(confirmOffboardUser)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
              >
                {busyId ? 'Đang khóa...' : 'Khóa ngay'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Thêm nhân sự */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
          onClick={() => !submitting && setAddOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200/80 rounded-xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Thêm nhân sự</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="px-5 py-4 space-y-3.5">
              <div>
                <label htmlFor="user-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Họ và tên
                </label>
                <input
                  id="user-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Đỗ Lan Anh"
                  className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
                />
                {formErrors.name && <p className="mt-1 text-xs text-rose-700">{formErrors.name}</p>}
              </div>

              <div>
                <label htmlFor="user-email" className="block text-xs font-medium text-slate-700 mb-1">
                  Email
                </label>
                <input
                  id="user-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ten.nhanvien@novasme.vn"
                  className="w-full px-3 py-2 rounded-lg text-sm font-mono border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Dùng email Google công ty của nhân sự.
                </p>
                {formErrors.email && <p className="mt-1 text-xs text-rose-700">{formErrors.email}</p>}
              </div>

              <div>
                <label htmlFor="user-dept" className="block text-xs font-medium text-slate-700 mb-1">
                  Phòng ban
                </label>
                <input
                  id="user-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="VD: Vận hành"
                  className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
                />
                {formErrors.department && (
                  <p className="mt-1 text-xs text-rose-700">{formErrors.department}</p>
                )}
              </div>

              <div>
                <label htmlFor="user-role" className="block text-xs font-medium text-slate-700 mb-1">
                  Vai trò
                </label>
                <select
                  id="user-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-900"
                >
                  <option value="STAFF">STAFF</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>

              <div className="pt-1 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-50"
                >
                  {submitting ? 'Đang lưu...' : 'Lưu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
