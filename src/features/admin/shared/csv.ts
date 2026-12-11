function quote(value: unknown) {
  const text =
    value instanceof Date ? value.toISOString() : String(value ?? "");
  const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function csvResponse(
  filename: string,
  headers: string[],
  rows: unknown[][],
) {
  const body = [headers, ...rows]
    .map((row) => row.map(quote).join(","))
    .join("\r\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
