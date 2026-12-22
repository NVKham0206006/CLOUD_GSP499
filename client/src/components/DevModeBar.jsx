const DEV_OPTIONS = [
  { value: 'ADMIN', label: 'Admin' },
  { value: 'MANAGER', label: 'Manager' },
  { value: 'STAFF', label: 'Staff' },
  { value: 'REVOKED', label: 'Đã khóa (403)' },
  { value: 'NONE', label: 'Người lạ (401)' },
];

export default function DevModeBar({ authMode, devRole, onChangeRole }) {
  // Ràng buộc bắt buộc: chỉ hiển thị khi AUTH_MODE === 'local', ẩn hoàn toàn trên Cloud Run (iap)
  if (authMode !== 'local') return null;

  return (
    <div
      role="group"
      aria-label="Local Dev Mode Role Switcher"
      className="fixed left-1/2 bottom-4 -translate-x-1/2 z-40 flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 shadow-lg max-w-[95vw] overflow-x-auto"
    >
      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-2 whitespace-nowrap">
        Dev Mode:
      </span>
      {DEV_OPTIONS.map((opt) => {
        const active = devRole === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChangeRole(opt.value)}
            className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              active
                ? 'bg-[#1D4ED8] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
