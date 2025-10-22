"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { DataGrid, GridColDef, GridRenderCellParams } from "@mui/x-data-grid";
import { useEffect, useMemo, useState } from "react";
import type { AppSubmission } from "@/lib/types";
import { safeLocalStorageGet, safeLocalStorageSet } from "@/lib/storage";

interface ApiListResponse {
  data: AppSubmission[];
  page: number;
  pageSize: number;
  total: number;
}

async function fetchApps(params: {
  page: number;
  pageSize: number;
  search: string;
  status?: string;
}) {
  const qs = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
    ...(params.search ? { search: params.search } : {}),
    ...(params.status ? { status: params.status } : {}),
  });
  const res = await fetch(`/api/apps?${qs.toString()}`);
  if (!res.ok) throw new Error("Failed to load");
  return (await res.json()) as ApiListResponse;
}

async function patchApp(id: string, action: "approve" | "reject" | "flag") {
  const res = await fetch(`/api/apps/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action }),
  });
  if (!res.ok) throw new Error("Failed to update");
  return (await res.json()) as AppSubmission;
}

export default function Home() {
  const qc = useQueryClient();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(() =>
    safeLocalStorageGet<number>("pageSize", 10)
  );
  const [search, setSearch] = useState(() =>
    safeLocalStorageGet<string>("search", "")
  );
  const [status, setStatus] = useState<string | undefined>(() =>
    safeLocalStorageGet<string | undefined>("status", undefined)
  );

  useEffect(() => {
    safeLocalStorageSet("pageSize", pageSize);
  }, [pageSize]);
  useEffect(() => {
    const handle = setTimeout(() => safeLocalStorageSet("search", search), 300);
    return () => clearTimeout(handle);
  }, [search]);
  useEffect(() => {
    safeLocalStorageSet("status", status);
  }, [status]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["apps", { page: page + 1, pageSize, search, status }],
    queryFn: () => fetchApps({ page: page + 1, pageSize, search, status }),
    placeholderData: keepPreviousData,
  });

  const mutation = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: "approve" | "reject" | "flag";
    }) => patchApp(id, action),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["apps"] });
    },
  });

  const columns = useMemo<GridColDef<AppSubmission>[]>(
    () => [
      { field: "name", headerName: "Name", flex: 1 },
      { field: "description", headerName: "Description", flex: 2 },
      { field: "status", headerName: "Status", width: 140 },
      {
        field: "submittedAt",
        headerName: "Submitted",
        width: 180,
        renderCell: (params: GridRenderCellParams<AppSubmission>) =>
          new Date(params.row.submittedAt).toLocaleString(),
      },
      {
        field: "actions",
        headerName: "Actions",
        width: 260,
        renderCell: (params: GridRenderCellParams<AppSubmission>) => (
          <div className="flex gap-2">
            <button
              className="px-2 py-1 rounded bg-green-600 text-white"
              onClick={() =>
                mutation.mutate({ id: params.row.id, action: "approve" })
              }
            >
              Approve
            </button>
            <button
              className="px-2 py-1 rounded bg-red-600 text-white"
              onClick={() =>
                mutation.mutate({ id: params.row.id, action: "reject" })
              }
            >
              Reject
            </button>
            <button
              className="px-2 py-1 rounded bg-yellow-500 text-white"
              onClick={() =>
                mutation.mutate({ id: params.row.id, action: "flag" })
              }
            >
              Flag
            </button>
          </div>
        ),
      },
    ],
    [mutation]
  );

  return (
    <main className="min-h-screen p-6 grid grid-cols-[220px_1fr] gap-6">
      <aside className="space-y-4">
        <h1 className="text-xl font-semibold">AppStore Moderation</h1>
        <input
          value={search}
          onChange={(e) => {
            setPage(0);
            setSearch(e.target.value);
          }}
          placeholder="Search by name"
          className="w-full border rounded px-3 py-2"
        />
        <select
          value={status ?? ""}
          onChange={(e) => {
            setPage(0);
            setStatus(e.target.value || undefined);
          }}
          className="w-full border rounded px-3 py-2"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="flagged">Flagged</option>
        </select>
      </aside>
      <section className="flex flex-col gap-4">
        {isError && <div className="text-red-600">Failed to load apps.</div>}
        <div style={{ height: 600, width: "100%" }}>
          <DataGrid
            rows={data?.data ?? []}
            columns={columns}
            getRowId={(r) => r.id}
            loading={isLoading}
            pagination
            paginationMode="server"
            rowCount={data?.total ?? 0}
            pageSizeOptions={[5, 10, 20, 50]}
            onPaginationModelChange={(model) => {
              setPage(model.page);
              setPageSize(model.pageSize);
            }}
            paginationModel={{ page, pageSize }}
          />
        </div>
      </section>
    </main>
  );
}
