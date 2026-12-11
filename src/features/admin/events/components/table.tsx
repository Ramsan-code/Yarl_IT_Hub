"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { changeEvents } from "../actions/events";
import type { listEvents } from "../services/events";
import { EmptyState } from "../../shared/ui";
import { ConfirmDialog } from "../../shared/confirm-dialog";

type Data = Awaited<ReturnType<typeof listEvents>>;
type Row = Data["rows"][number];
const columns: ColumnDef<Row>[] = [
  {
    id: "cover",
    header: "Cover",
    cell: ({ row }) => {
      const image = row.original.images[0];
      return image ? (
        <img
          src={image.url}
          alt={image.altText}
          loading="lazy"
          className="size-10 rounded-lg object-cover"
        />
      ) : (
        "—"
      );
    },
  },
  {
    id: "title",
    header: "Title",
    accessorKey: "title",
    cell: ({ row }) => (
      <Link
        className="font-semibold underline underline-offset-3"
        href={`/admin/events/${row.original.id}/edit`}
      >
        {row.original.title}
      </Link>
    ),
  },
  {
    id: "category",
    header: "Category",
    accessorFn: (row) => row.category?.name ?? "—",
  },
  {
    id: "date",
    header: "Date",
    accessorFn: (row) => row.date.toISOString().slice(0, 10),
  },
  { id: "location", header: "Location", accessorKey: "location" },
  { id: "hours", header: "Hours", accessorKey: "hoursVolunteered" },
  { id: "images", header: "Images", accessorFn: (row) => row._count.images },
  {
    id: "status",
    header: "Status",
    accessorFn: (row) =>
      row.status.charAt(0) + row.status.slice(1).toLowerCase(),
  },
  { id: "views", header: "Views", accessorKey: "views" },
  {
    id: "updated",
    header: "Updated",
    accessorFn: (row) => row.updatedAt.toISOString().slice(0, 10),
  },
];

export function EventsTable({
  data,
  canEdit,
}: {
  data: Data;
  canEdit: boolean;
}) {
  const router = useRouter();
  const search = useSearchParams();
  const [selection, setSelection] = useState<Record<string, boolean>>({});
  const [visibility, setVisibility] = useState<Record<string, boolean>>({});
  const [operation, setOperation] = useState("publish");
  const [category, setCategory] = useState("");
  const [confirm, setConfirm] = useState<string[]>([]);
  const [pending, start] = useTransition();
  // TanStack Table manages the controlled selection and column visibility states.
  const table = useReactTable({
    data: data.rows,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    state: { rowSelection: selection, columnVisibility: visibility },
    onRowSelectionChange: setSelection,
    onColumnVisibilityChange: setVisibility,
  });
  const ids = table.getSelectedRowModel().rows.map((row) => row.id);
  const href = (values: Record<string, string>) => {
    const params = new URLSearchParams(search.toString());
    for (const [key, value] of Object.entries(values)) params.set(key, value);
    return `/admin/events?${params}`;
  };

  function apply(action: string, ids: string[]) {
    start(async () => {
      const result = await changeEvents({
        ids,
        operation: action,
        categoryId: category || null,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setSelection({});
      router.refresh();
      toast.success(
        action === "delete" ? "Events moved to trash." : "Events updated.",
        action === "delete"
          ? {
              action: {
                label: "Undo",
                onClick: async () => {
                  const restored = await changeEvents({
                    ids: result.data.ids,
                    operation: "restore",
                    deletion: result.data.deletion,
                  });
                  if (restored.success) {
                    toast.success("Events restored.");
                    router.refresh();
                  } else toast.error(restored.error);
                },
              },
            }
          : undefined,
      );
    });
  }

  if (!data.rows.length)
    return <EmptyState>No events match these filters.</EmptyState>;
  return (
    <section className="admin-card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 p-4">
        {canEdit && (
          <>
            <span className="text-sm">{ids.length} selected</span>
            <select
              aria-label="Bulk action"
              value={operation}
              onChange={(event) => setOperation(event.target.value)}
            >
              <option value="publish">Publish</option>
              <option value="unpublish">Unpublish</option>
              <option value="archive">Archive</option>
              <option value="category">Change category</option>
              <option value="delete">Delete</option>
            </select>
            {operation === "category" && (
              <select
                aria-label="New category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">Uncategorized</option>
                {data.categories.map((category) => (
                  <option value={category.id} key={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            )}
            <button
              className="admin-button"
              disabled={!ids.length || pending}
              onClick={() =>
                operation === "delete" ? setConfirm(ids) : apply(operation, ids)
              }
            >
              Apply
            </button>
          </>
        )}
        <details className="relative ml-auto text-sm">
          <summary className="cursor-pointer">Columns</summary>
          <div className="admin-card absolute right-0 z-10 grid w-32 gap-2 p-3">
            {table
              .getAllLeafColumns()
              .filter((col) => col.id !== "title")
              .map((col) => (
                <label key={col.id} className="flex gap-2">
                  <input
                    type="checkbox"
                    checked={col.getIsVisible()}
                    onChange={col.getToggleVisibilityHandler()}
                  />
                  {String(col.columnDef.header)}
                </label>
              ))}
          </div>
        </details>
      </div>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--admin-bg)]">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {canEdit && (
                  <th className="p-3">
                    <input
                      type="checkbox"
                      aria-label="Select all events on page"
                      checked={table.getIsAllRowsSelected()}
                      onChange={table.getToggleAllRowsSelectedHandler()}
                    />
                  </th>
                )}
                {group.headers.map((header) => (
                  <th
                    key={header.id}
                    className="whitespace-nowrap p-3"
                    aria-sort={
                      data.options.sort === header.id
                        ? data.options.dir === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                  >
                    {header.id === "cover" ? (
                      "Cover"
                    ) : (
                      <Link
                        href={href({
                          sort: header.id,
                          dir:
                            data.options.sort === header.id &&
                            data.options.dir === "asc"
                              ? "desc"
                              : "asc",
                          page: "1",
                        })}
                      >
                        {String(header.column.columnDef.header)}
                        {data.options.sort === header.id &&
                          (data.options.dir === "asc" ? " ↑" : " ↓")}
                      </Link>
                    )}
                  </th>
                ))}
                {canEdit && <th className="p-3">Actions</th>}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr className="border-t border-[var(--admin-line)]" key={row.id}>
                {canEdit && (
                  <td className="p-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${row.original.title}`}
                      checked={row.getIsSelected()}
                      onChange={row.getToggleSelectedHandler()}
                    />
                  </td>
                )}
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="p-3">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
                {canEdit && (
                  <td className="p-3">
                    <details>
                      <summary className="cursor-pointer">Actions</summary>
                      <div className="grid gap-1">
                        <button
                          className="admin-button"
                          disabled={pending}
                          onClick={() => apply("duplicate", [row.id])}
                        >
                          Duplicate
                        </button>
                        <button
                          className="admin-button"
                          onClick={() => setConfirm([row.id])}
                        >
                          Delete
                        </button>
                      </div>
                    </details>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="grid gap-3 p-4 pt-0 lg:hidden">
        {table.getRowModel().rows.map((row) => (
          <li className="admin-card grid gap-2 p-4 text-sm" key={row.id}>
            {canEdit && (
              <label className="flex gap-2">
                <input
                  type="checkbox"
                  checked={row.getIsSelected()}
                  onChange={row.getToggleSelectedHandler()}
                />
                Select {row.original.title}
              </label>
            )}
            {row.getVisibleCells().map((cell) => (
              <div className="flex items-center gap-3" key={cell.id}>
                {cell.column.id !== "cover" && (
                  <span className="min-w-16 text-[var(--admin-muted)]">
                    {String(cell.column.columnDef.header)}
                  </span>
                )}
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </div>
            ))}
            {canEdit && (
              <div className="flex gap-2">
                <button
                  className="admin-button"
                  disabled={pending}
                  onClick={() => apply("duplicate", [row.id])}
                >
                  Duplicate
                </button>
                <button
                  className="admin-button"
                  onClick={() => setConfirm([row.id])}
                >
                  Delete
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <nav
        aria-label="Events pagination"
        className="flex items-center justify-between border-t border-[var(--admin-line)] p-4 text-sm"
      >
        <span>
          {data.total} events · Page {data.page} of {data.pages}
        </span>
        <div className="flex gap-2">
          {data.page > 1 && (
            <Link
              className="admin-button"
              href={href({ page: String(data.page - 1) })}
            >
              Previous
            </Link>
          )}
          {data.page < data.pages && (
            <Link
              className="admin-button"
              href={href({ page: String(data.page + 1) })}
            >
              Next
            </Link>
          )}
        </div>
      </nav>
      <ConfirmDialog
        open={confirm.length > 0}
        onOpenChange={(open) => {
          if (!open) setConfirm([]);
        }}
        title="Delete selected events?"
        description="The events will be removed from the public gallery. You can undo this immediately afterward."
        onConfirm={() => apply("delete", confirm)}
      />
    </section>
  );
}
