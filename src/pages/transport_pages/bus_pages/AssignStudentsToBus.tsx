import  { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { type RootState } from '../../../features/store/store';

import { Button } from '../../../shared/ui/Button';
import { SearchSelect } from '../../../shared/ui/SearchSelect';
import { SideModal } from '../../../shared/ui/SideModal';
import { toast } from '../../../shared/ui/ToastContext';
import { useGetClasses } from '../../../api_services/schoolConfig_api/classApi';
import { useGetSections } from '../../../api_services/schoolConfig_api/sectionApi';
import { useBulkAssignBusToStudents, useGetAllStudents } from '../../../api_services/student_api/studentMainApi';


interface AssignStudentsToBusProps {
  busId: string;
  busLabel?: string; // e.g. registration number — shown in the modal header
}

interface StudentRow {
  _id: string;
  studentName: string;
  srId?: string;
  className?: string;
  sectionName?: string;
  classId?: { _id: string; className: string } | string;
  sectionId?: { _id: string; sectionName: string } | string;
  busId?: string | null;
}

const PAGE_LIMIT = 20;

const resolveClassName = (row: StudentRow) =>
  row.className || (typeof row.classId === 'object' ? row.classId?.className : undefined) || '—';

const resolveSectionName = (row: StudentRow) =>
  row.sectionName || (typeof row.sectionId === 'object' ? row.sectionId?.sectionName : undefined) || '—';

/**
 * Outer shell: just the trigger button + the SideModal frame.
 * The heavy content (student list, class/section lookups, the already-assigned
 * prefill fetch) is mounted ONLY while isOpen is true — see the `{isOpen && ...}`
 * below — so none of those queries fire until the staff actually clicks the button.
 */
export default function AssignStudentsToBus({ busId, busLabel }: AssignStudentsToBusProps) {
  const [isOpen, setIsOpen] = useState(false);
  const handleClose = () => setIsOpen(false);

  return (
    <>
      <Button variant="primary" leftIcon="fas fa-user-plus" onClick={() => setIsOpen(true)}>
        Assign Students
      </Button>

      <SideModal
        isOpen={isOpen}
        onClose={handleClose}
        title={busLabel ? `Assign Students · ${busLabel}` : 'Assign Students to Bus'}
        width="w-full sm:w-[480px] md:w-[560px] lg:w-[640px]"
      >
        {isOpen && <AssignStudentsModalBody busId={busId} onDone={handleClose} />}
      </SideModal>
    </>
  );
}

/* ----------------------------------------------------------------------- */

function AssignStudentsModalBody({ busId, onDone }: { busId: string; onDone: () => void }) {
  const { schoolId } = useSelector((state: RootState) => state.auth);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [selected, setSelected] = useState<Record<string, StudentRow>>({});
//   const [prefilled, setPrefilled] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  // --- Classes / sections for the filter row ---
  const { data: classesData } = useGetClasses(schoolId!);
  const { data: sectionsData, isLoading: isSectionsLoading } = useGetSections({
    schoolId: schoolId!,
    classId,
  });

  const classOptions = useMemo(() => {
    const list =  classesData  || [];
    return [{ label: 'All classes', value: '' }, ...list.map((c: any) => ({ label: c.className, value: c._id }))];
  }, [classesData]);

  const sectionOptions = useMemo(() => {
    const list = sectionsData || [];
    return [{ label: 'All sections', value: '' }, ...list.map((s: any) => ({ label: s.sectionName, value: s._id }))];
  }, [sectionsData]);

  // --- Prefill: students already on this bus, fetched once on open ---
  // NOTE: assumes /student/getall accepts a `busId` filter. If it doesn't yet,
  // that's a one-line backend add: `if (req.query.busId) filter.busId = req.query.busId;`
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useGetAllStudents({
    schoolId: schoolId!,
    search: debouncedSearch || undefined,
    classId: classId || undefined,
    sectionId: sectionId || undefined,
    limit: PAGE_LIMIT,
  } as any);

   const students: StudentRow[] = useMemo(() => {
    const pages = (data as any)?.pages || [];
    return pages.flat();
  }, [data]);

  // --- Infinite scroll: observe a sentinel div at the bottom of the list ---
  const listContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const handleIntersect = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [hasNextPage, isFetchingNextPage, fetchNextPage]
  );

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = listContainerRef.current;
    if (!sentinel || !root) return;

    const observer = new IntersectionObserver(handleIntersect, {
      root, // the scrollable list div, not the window
      rootMargin: '150px', // start loading a bit before it's fully in view
      threshold: 0,
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [handleIntersect, students.length]); // re-attach if the list node identity changes



  const selectedCount = Object.keys(selected).length;

  const toggleStudent = (row: StudentRow) => {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[row._id]) delete next[row._id];
      else next[row._id] = row;
      return next;
    });
  };

  const allOnPageSelected = students.length > 0 && students.every((s) => selected[s._id]);
  const toggleSelectAllOnPage = () => {
    setSelected((prev) => {
      const next = { ...prev };
      if (allOnPageSelected) students.forEach((s) => delete next[s._id]);
      else students.forEach((s) => { next[s._id] = s; });
      return next;
    });
  };

  const bulkAssign = useBulkAssignBusToStudents();

  const handleAssign = async () => {
    if (selectedCount === 0) {
      toast.error('Select at least one student.');
      return;
    }
    try {
      const result = await bulkAssign.mutateAsync({
        studentIds: Object.keys(selected),
        busId,
      });
      toast.success(`Bus assigned to ${(result as any)?.modified ?? selectedCount} student(s).`);
      onDone();
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign bus to students.');
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">

      {/* Selected summary */}
      <div className="flex items-center justify-between bg-primary-soft border border-primary/20 rounded-lg px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center shrink-0">
            {selectedCount}
          </span>
          <span className="text-sm font-medium text-foreground">
            student{selectedCount === 1 ? '' : 's'} selected
          </span>
        </div>
        {selectedCount > 0 && (
          <button
            onClick={() => setSelected({})}
            className="text-xs font-semibold text-danger hover:underline shrink-0"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Search + class + section — same row from sm up, stacked on mobile */}
      <div className="flex flex-col sm:flex-row gap-2 shrink-0">
        <div className="relative flex-1 min-w-0">
          <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs"></i>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or SR ID..."
            className="w-full h-9 pl-8 pr-3 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <div className="flex gap-2 shrink-0">
          <div className="w-[48%] sm:w-[130px]">
            <SearchSelect
              options={classOptions}
              value={classId}
              onChange={(opt) => { setClassId(String(opt.value)); setSectionId(''); }}
              placeholder="Class"
            />
          </div>
          <div className="w-[48%] sm:w-[130px]">
            <SearchSelect
              options={sectionOptions}
              value={sectionId}
              onChange={(opt) => setSectionId(String(opt.value))}
              placeholder={isSectionsLoading ? 'Loading…' : 'Section'}
            />
          </div>
        </div>
      </div>

      {/* Select all on current page */}
      {students.length > 0 && (
        <label className="flex items-center gap-2 text-xs font-semibold text-muted uppercase tracking-wide shrink-0 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={allOnPageSelected}
            onChange={toggleSelectAllOnPage}
            className="w-4 h-4 accent-primary rounded"
          />
          Select all on this page
        </label>
      )}

      {/* List */}
      <div
        ref={listContainerRef}
        className="flex-1 overflow-y-auto border border-border rounded-lg divide-y divide-border bg-background min-h-[200px]"
      >
        {isLoading && (
          <div className="p-8 text-center text-muted text-sm">
            <i className="fas fa-spinner fa-spin mr-2"></i> Loading students...
          </div>
        )}
        {isError && !isLoading && (
          <div className="p-8 text-center text-danger text-sm">Failed to load students.</div>
        )}
        {!isLoading && !isError && students.length === 0 && (
          <div className="p-8 text-center text-muted text-sm">No students match these filters.</div>
        )}
        {students.map((row) => {
          const isChecked = !!selected[row._id];
          return (
            <label
              key={row._id}
              className={`flex items-center gap-3 px-3 sm:px-4 py-2.5 cursor-pointer transition-colors ${
                isChecked ? 'bg-primary-soft' : 'hover:bg-surface'
              }`}
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => toggleStudent(row)}
                className="w-4 h-4 accent-primary rounded shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground truncate">{row.studentName}</p>
                <p className="text-xs text-muted font-mono truncate">
                  SR ID: {row.srId || '—'} · {resolveClassName(row)} - {resolveSectionName(row)}
                </p>
              </div>
              {row.busId && String(row.busId) === String(busId) && (
                <span className="text-[10px] font-semibold text-success bg-success/10 px-2 py-0.5 rounded-full shrink-0">
                  On this bus
                </span>
              )}
            </label>
          );
        })}

        {/* Sentinel: invisible, triggers fetchNextPage when it scrolls into view */}
        {hasNextPage && (
          <div ref={sentinelRef} className="h-px w-full" />
        )}

        {isFetchingNextPage && (
          <div className="p-3 flex justify-center">
            <i className="fas fa-spinner fa-spin text-muted text-sm"></i>
          </div>
        )}
        {!hasNextPage && students.length > 0 && (
          <div className="p-3 text-center text-[11px] text-muted">End of list</div>
        )}
      </div> 

      {/* Footer actions */}
      <div className="flex gap-2 pt-2 border-t border-border shrink-0">
        <Button variant="outline" className="flex-1" onClick={onDone}>
          Cancel
        </Button>
        <Button
          variant="primary"
          className="flex-1"
          onClick={handleAssign}
          isLoading={bulkAssign.isPending}
          disabled={selectedCount === 0}
          leftIcon="fas fa-bus"
        >
          Assign {selectedCount > 0 ? `${selectedCount} ` : ''}Student{selectedCount === 1 ? '' : 's'}
        </Button>
      </div>
    </div>
  );
}