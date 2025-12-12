import "../../styles/table.css";

export default function DataTable({
  columns = [],
  rows = [],
  selectedId,
  onSelect,
}){
  return (
    <div className="tableWrap">
      <table className="table">
        <thead>
          <tr>
            {columns.map((c) => {
              const thClass = [
                c.sticky ? "is-sticky" : "",
                c.headerGrey ? "is-greyHeader" : "",
              ].filter(Boolean).join(" ");

              return (
                <th key={c.key} className={thClass}>
                  {c.label}
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody>
          {rows.map((r, idx) => {
            const rowId = r?.id ?? String(idx);

            const trClass = [
              selectedId && rowId === selectedId ? "is-selectedRow" : "",
              r?.__isDraft ? "is-draftRow" : "",
            ].filter(Boolean).join(" ");

            return (
              <tr
                key={rowId}
                className={trClass}
                onClick={() => {
                  if (!onSelect) return;
                  if (r?.__isDraft) return;
                  onSelect(r);
                }}
              >
                {columns.map((c) => {
                  const baseTd = c.sticky ? "is-sticky" : "";
                  const extra =
                    typeof c.tdClassName === "function"
                      ? c.tdClassName(r)
                      : (c.tdClassName || "");
                  const tdClass = [baseTd, extra].filter(Boolean).join(" ");

                  const content = c.render ? c.render(r) : String(r?.[c.key] ?? "");

                  return (
                    <td key={c.key} className={tdClass}>
                      {content}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
