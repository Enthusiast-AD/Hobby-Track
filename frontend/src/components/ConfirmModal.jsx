export default function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = "Confirm",
    danger = false,
}) {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="t-modal commit-surface-elevated rounded-2xl p-6 w-full max-w-sm shadow-2xl space-y-5"
            >
                <div>
                    <h3 className="font-heading text-lg font-semibold text-white">
                        {title}
                    </h3>
                    <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
                        {message}
                    </p>
                </div>

                <div className="flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] t-press cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onConfirm();
                            onClose();
                        }}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold t-press cursor-pointer ${
                            danger
                                ? "bg-red-500 hover:bg-red-400 text-white"
                                : "bg-white hover:bg-blue-50 text-[#04060b]"
                        }`}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
