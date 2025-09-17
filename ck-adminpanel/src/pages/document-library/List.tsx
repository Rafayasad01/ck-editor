import { TopBar } from '@/components/TopBar';
import { Button } from '@/components/ui/button';
import { SidebarInset } from '@/components/ui/sidebar';

import service from '@/services/adminapp/document-library';
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Loader2, ExternalLink } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import DeleteDialog from '@/components/DeletePopup';
import { Paginator } from '@/components/Paginator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { DropdownMenuCheckboxItem } from '@radix-ui/react-dropdown-menu';

type DocSeriesRow = {
  series_id: string;
  series_title: string;
  series_slug: string;
  department_name: string;
  chapters: string[]; // URLs
};

const fileType = (url: string) => {
  const u = url.toLowerCase();
  if (u.endsWith('.pdf')) return 'PDF';
  if (u.endsWith('.docx')) return 'DOCX';
  if (u.endsWith('/content.json') || u.endsWith('content.json')) return 'JSON';
  return 'FILE';
};

const SeriesPage = () => {
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize] = useState(10);
  const [total, setTotal] = useState(0); // total records
  const [totalPages, setTotalPages] = useState(0);
  const [list, setList] = useState<DocSeriesRow[]>([]);

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState({});
  const [mainIsLoader, setMainIsLoader] = useState(true);

  const [isLoader, setIsLoader] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editFormData, setEditFormData] = useState<any>();

  const ToastHandler = (text: string) => {
    return toast({
      description: text,
      className: cn(
        'top-0 right-0 flex fixed md:max-w-[420px] md:top-4 md:right-4 z-[9999]'
      ),
      style: {
        backgroundColor: '#5CB85C',
        color: 'white',
        zIndex: 9999,
      },
    });
  };

  const columns: ColumnDef<DocSeriesRow>[] = useMemo(
    () => [
      {
        accessorKey: 'series_title',
        header: 'Series',
        cell: ({ row }) => (
          <div className="font-semibold capitalize">
            {row.original.series_title}
            <div className="text-xs text-muted-foreground">
              {/* /{row.original.series_slug} */}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'department_name',
        header: 'Department',
        cell: ({ row }) => <div>{row.original.department_name || '—'}</div>,
      },
      {
        id: 'download_count',
        header: 'Documents',
        cell: ({ row }) => (
          <div className="font-medium">
            {row.original.chapters?.length || 0}
          </div>
        ),
      },
      {
        id: 'links',
        header: 'Links',
        cell: ({ row }) => {
          const urls = row.original.chapters || [];
          if (!urls.length)
            return <span className="text-muted-foreground">—</span>;
          return (
            <div className="flex flex-wrap gap-2">
              {urls.map((url, idx) => (
                <a
                  key={`${row.original.series_id}-${idx}`}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs hover:bg-accent"
                  title={url}
                >
                  <ExternalLink className="h-3 w-3" />
                  {fileType(url)}
                </a>
              ))}
            </div>
          );
        },
      },
    ],
    []
  );

  const fetchList = async () => {
    setMainIsLoader(true);
    try {
      const res = await service.list({
        dept: '',
        seriesId: '',
        page,
        pageSize,
      });
      if (res?.data?.success) {
        const data = res.data.data;
        setList(data.list as DocSeriesRow[]);
        setTotal(data.total);
        setTotalPages(Math.max(1, Math.ceil(data.total / pageSize)));
      }
    } catch (err) {
      // optional toast
    } finally {
      setMainIsLoader(false);
    }
  };

  useEffect(() => {
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
  };

  const handleKeyPress = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      // If you add a backend search, pass `search` to service.list
      setPage(0);
      fetchList();
    }
  };

  const handlePageChange = async (newPage: number) => {
    // your API expects `page`, not `newPage`
    setPage(newPage);
  };

  const table = useReactTable({
    data: list ?? [],
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  });

  return (
    <div className=" bg-white p-2 rounded-[20px] shadow-2xl mt-5">
      <TopBar title="Admin Users" />
      <SidebarInset className="flex flex-1 flex-col gap-4 p-4 pt-0">
        <div className="w-full">
          <div className="flex items-center py-4 justify-between">
            <h2 className="text-tertiary-bg font-semibold text-[20px] leading-normal capitalize">
              Document Library
            </h2>
            <div className="flex gap-3 items-center">
              <Input
                placeholder="Search Documents..."
                value={search}
                onChange={handleChange}
                onKeyPress={handleKeyPress}
                className="w-[461px] h-[35px] rounded-[23px] bg-mars-bg/50"
              />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">Columns</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {table
                    .getAllColumns()
                    .filter((column) => column.getCanHide?.())
                    .map((column) => {
                      return (
                        <DropdownMenuCheckboxItem
                          key={column.id}
                          className="capitalize"
                          checked={column.getIsVisible()}
                          onCheckedChange={(value) =>
                            column.toggleVisibility(!!value)
                          }
                        >
                          {column.id}
                        </DropdownMenuCheckboxItem>
                      );
                    })}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          <div className="rounded-md border">
            {mainIsLoader ? (
              <div className="flex justify-center items-center h-[50px]">
                <Loader2 className="animate-spin" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableHead key={header.id}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody className="bg-earth-bg">
                  {table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map((row) => (
                      <TableRow
                        key={row.id}
                        data-state={row.getIsSelected() && 'selected'}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={columns.length}
                        className="h-24 text-center"
                      >
                        No results.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </div>

          {list?.length ? (
            <div className="flex items-center justify-center space-x-2 pt-4">
              <div className="my-5 flex justify-center w-full">
                <Paginator
                  pageSize={pageSize}
                  currentPage={page}
                  totalPages={totalPages} // <-- pass number of pages, not total records
                  onPageChange={handlePageChange}
                  showPreviousNext
                />
              </div>
            </div>
          ) : null}
        </div>
      </SidebarInset>

      {deleteOpen && (
        <DeleteDialog
          isLoader={isLoader}
          isOpen={deleteOpen}
          setIsOpen={setDeleteOpen}
          title={'User'}
          formData={editFormData}
          callback={() => {}}
        />
      )}
    </div>
  );
};

export default SeriesPage;
