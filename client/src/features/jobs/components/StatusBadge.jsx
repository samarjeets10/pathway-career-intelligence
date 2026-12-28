import { STATUS_LABEL } from "../constants";


const TONES = {
    saved: "bg-muted text-foreground",
    applied: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
    interviewing: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    offer: "bg-green-500/10 text-green-700 dark:text-green-400",
    rejected: "bg-red-500/10 text-red-700 dark:text-red-400",
    archived: "bg-muted text-muted-foreground"
};

function StatusBadge({ status }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[status] || TONES.saved}`}>
        {STATUS_LABEL[status] || status}
    </span>
)
}

export default StatusBadge;