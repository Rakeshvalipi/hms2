export default function StatusBadge({ status }) {
    const normalizedStatus = String(status || "")
        .toLowerCase()
        .replaceAll(" ", "-");

    return (
        <span className={`status-badge status-${normalizedStatus}`}>
            {status || "Unknown"}
        </span>
    );
}