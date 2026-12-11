export function DateFilter({
  range,
  from,
  to,
}: {
  range: string;
  from?: string;
  to?: string;
}) {
  return (
    <form className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1 text-xs">
        Period
        <select name="range" defaultValue={range}>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last year</option>
          <option value="custom">Custom dates</option>
        </select>
      </label>
      <label className="grid gap-1 text-xs">
        From
        <input type="date" name="from" defaultValue={from} />
      </label>
      <label className="grid gap-1 text-xs">
        Through
        <input type="date" name="to" defaultValue={to} />
      </label>
      <button className="admin-button">Apply</button>
    </form>
  );
}
