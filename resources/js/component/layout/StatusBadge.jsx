const statusStyles = {
  active: "bg-[#E8F5EE] text-[#15683E]",
  waiting: "bg-[#FEF6DC] text-[#946505]",
  inactive: "bg-[#FDECEC] text-[#B42318]",
  processing: "bg-[#EBF3FD] text-[#1D5A96]",
  ended: "bg-[#F0F3F1] text-[#5A6962]",
  neutral: "bg-[#F0F3F1] text-[#5A6962]",
};

function StatusBadge({ variant = "neutral", children }) {
  const styles = statusStyles[variant] ?? statusStyles.neutral;

  return (
    <span className={`inline-flex items-center gap-2 rounded-md px-2 py-1 text-[11px] font-medium leading-none ${styles}`}>
      <span className="h-[5px] w-[5px] rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}

export default StatusBadge;
