import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
    X,
    Search,
    Trash2,
    RotateCcw,
    AlertTriangle,
    CheckCircle2,
    ChevronDown,
    Loader2
} from "lucide-react";

import "../../../styles/admin/courseManagement.css";


const getCategoryLabel = (category) => {
    if (category === "MAJOR") return "Major";
    if (category === "GE") return "GE";
    if (category === "ELECTIVE") return "Elective";
    return "Other";
};


function ImportCoursesModal({
    courses,
    originalCount,
    existingCourseCodes,
    fileName,
    isImporting,
    isValidating,
    validation,
    autoCreateMissing,
    autoCreateRows,
    autoCreateItems,
    onToggleAutoCreateMissing,
    onToggleAutoCreateRow,
    onToggleAutoCreateRowsBatch,
    onToggleAutoCreateItem,
    error,
    onRemoveCourse,
    onRestoreAll,
    onConfirm,
    onClose
}) {
    const dialogRef = useRef(null);
    const pressedOutsideRef = useRef(false);
    const masterCheckboxRef = useRef(null);
    const visibleRowsCheckboxRef = useRef(null);

    const titleId = useId();
    const tableCaptionId = useId();
    const autoCreateId = useId();

    const [search, setSearch] = useState("");
    const [activeFilter, setActiveFilter] = useState("all");

    const existingCodeSet = useMemo(
        () => new Set(existingCourseCodes || []),
        [existingCourseCodes]
    );

    const stagedCodeSet = useMemo(
        () =>
            new Set(
                courses
                    .map((course) => course.code?.trim().toUpperCase())
                    .filter(Boolean)
            ),
        [courses]
    );

    const removedCount = Math.max(0, (originalCount || courses.length) - courses.length);

    const validationErrors = useMemo(
        () => (Array.isArray(validation?.errors) ? validation.errors : []),
        [validation]
    );

    const rowValidationMap = useMemo(() => {
        const map = new Map();

        if (Array.isArray(validation?.rowResults)) {
            for (const rowResult of validation.rowResults) {
                map.set(rowResult.row, rowResult);
            }
        } else {
            for (const err of validationErrors) {
                map.set(err.row, {
                    row: err.row,
                    code: err.code,
                    status: "blocked",
                    issues: err.issues || [],
                    details: err.details || []
                });
            }
        }

        return map;
    }, [validation, validationErrors]);

    const blockedRowCount = validationErrors.length;

    const autoCreatePrerequisites = useMemo(() => {
        const missingSet = new Set();

        for (const course of courses) {
            const code = course.code?.trim().toUpperCase();
            if (code && existingCodeSet.has(code)) {
                continue;
            }

            const prereqs = String(course.prerequisiteCodes || "")
                .split(";")
                .map((item) => item.trim().toUpperCase())
                .filter(Boolean);

            for (const prereq of prereqs) {
                if (
                    prereq !== code &&
                    !existingCodeSet.has(prereq) &&
                    !stagedCodeSet.has(prereq)
                ) {
                    missingSet.add(prereq);
                }
            }
        }

        return Array.from(missingSet);
    }, [courses, existingCodeSet, stagedCodeSet]);

    const autoCreateInfo = validation?.autoCreate || null;
    const missingPrograms = useMemo(
        () => autoCreateInfo?.missingPrograms || [],
        [autoCreateInfo]
    );
    const missingCurriculums = useMemo(
        () => autoCreateInfo?.missingCurriculums || [],
        [autoCreateInfo]
    );
    const unreferencedCurriculums = useMemo(
        () => autoCreateInfo?.unreferencedCurriculums || [],
        [autoCreateInfo]
    );
    const missingPrerequisites = useMemo(
        () =>
            autoCreateInfo
                ? autoCreateInfo.missingPrerequisites || []
                : autoCreatePrerequisites,
        [autoCreateInfo, autoCreatePrerequisites]
    );
    const hasMissingItems = Boolean(
        autoCreateInfo?.hasMissingItems ||
        missingPrograms.length > 0 ||
        missingCurriculums.length > 0 ||
        unreferencedCurriculums.length > 0 ||
        missingPrerequisites.length > 0
    );

    const selectedAutoCreateRowSet = useMemo(
        () => new Set(autoCreateRows || []),
        [autoCreateRows]
    );

    const selectedProgramsSet = useMemo(
        () => new Set(autoCreateItems?.programs || []),
        [autoCreateItems]
    );
    const selectedCurriculumsSet = useMemo(
        () => new Set(autoCreateItems?.curriculums || []),
        [autoCreateItems]
    );
    const selectedUnreferencedSet = useMemo(
        () => new Set(autoCreateItems?.unreferencedCurriculums || []),
        [autoCreateItems]
    );
    const selectedPrerequisitesSet = useMemo(
        () => new Set(autoCreateItems?.prerequisites || []),
        [autoCreateItems]
    );

    const totalDetectedMissingItems =
        missingPrograms.length +
        missingCurriculums.length +
        unreferencedCurriculums.length +
        missingPrerequisites.length;

    const totalSelectedMissingItems =
        missingPrograms.filter((v) => selectedProgramsSet.has(v)).length +
        missingCurriculums.filter((v) => selectedCurriculumsSet.has(v)).length +
        unreferencedCurriculums.filter((v) => selectedUnreferencedSet.has(v)).length +
        missingPrerequisites.filter((v) => selectedPrerequisitesSet.has(v)).length;

    const allRowsChecked =
        courses.length > 0 &&
        courses.every((course, index) =>
            selectedAutoCreateRowSet.has(course.csvRow ?? index + 2)
        );
    const someRowsChecked =
        courses.some((course, index) =>
            selectedAutoCreateRowSet.has(course.csvRow ?? index + 2)
        );

    const allItemsChecked =
        totalDetectedMissingItems === 0 ||
        totalSelectedMissingItems === totalDetectedMissingItems;
    const someItemsChecked = totalSelectedMissingItems > 0;

    const masterChecked = Boolean(autoCreateMissing && allRowsChecked && allItemsChecked);
    const masterIndeterminate =
        !masterChecked && (someRowsChecked || someItemsChecked);

    const filterCounts = useMemo(() => {
        let blocked = 0;
        let notBlocked = 0;
        let valid = 0;
        let existing = 0;

        courses.forEach((course, index) => {
            const csvRow = course.csvRow ?? index + 2;
            const code = course.code?.trim().toUpperCase() || "";
            const rowStatus = rowValidationMap.get(csvRow)?.status;

            if (rowStatus === "blocked") {
                blocked += 1;
            } else {
                notBlocked += 1;
            }

            if (rowStatus === "valid") {
                valid += 1;
            }

            if (code && existingCodeSet.has(code)) {
                existing += 1;
            }
        });

        return {
            all: courses.length,
            blocked,
            not_blocked: notBlocked,
            valid,
            existing
        };
    }, [courses, rowValidationMap, existingCodeSet]);

    const filterOptions = useMemo(
        () => [
            { id: "all", label: "All", count: filterCounts.all },
            { id: "blocked", label: "Blocked", count: filterCounts.blocked },
            { id: "not_blocked", label: "Not Blocked", count: filterCounts.not_blocked },
            { id: "valid", label: "Valid", count: filterCounts.valid },
            { id: "existing", label: "Link Existing", count: filterCounts.existing }
        ],
        [filterCounts]
    );

    const activeFilterLabel = useMemo(() => {
        return filterOptions.find((option) => option.id === activeFilter)?.label || "All";
    }, [filterOptions, activeFilter]);

    const filteredCourses = useMemo(() => {
        const query = search.trim().toLowerCase();

        return courses
            .map((course, index) => ({
                course,
                originalIndex: index,
                csvRow: course.csvRow ?? index + 2
            }))
            .filter(({ course, csvRow }) => {
                const code = course.code?.trim().toUpperCase() || "";
                const rowValidation = rowValidationMap.get(csvRow);
                const rowStatus = rowValidation?.status;
                const isExisting = Boolean(code && existingCodeSet.has(code));

                if (activeFilter === "blocked" && rowStatus !== "blocked") {
                    return false;
                }

                if (activeFilter === "not_blocked" && rowStatus === "blocked") {
                    return false;
                }

                if (activeFilter === "valid" && rowStatus !== "valid") {
                    return false;
                }

                if (activeFilter === "existing" && !isExisting) {
                    return false;
                }

                if (!query) return true;

                const issueText = (rowValidation?.issues || []).join(" ");

                return [
                    `row ${csvRow}`,
                    course.code,
                    course.name,
                    course.department,
                    course.category,
                    course.curriculumAssignments,
                    course.prerequisiteCodes,
                    issueText
                ].some((field) =>
                    String(field || "").toLowerCase().includes(query)
                );
            });
    }, [courses, search, activeFilter, rowValidationMap, existingCodeSet]);

    const visibleRowNumbers = useMemo(
        () => filteredCourses.map((entry) => entry.csvRow),
        [filteredCourses]
    );

    const allVisibleRowsChecked =
        visibleRowNumbers.length > 0 &&
        visibleRowNumbers.every((row) => selectedAutoCreateRowSet.has(row));
    const someVisibleRowsChecked =
        visibleRowNumbers.some((row) => selectedAutoCreateRowSet.has(row));

    useEffect(() => {
        if (masterCheckboxRef.current) {
            masterCheckboxRef.current.indeterminate = masterIndeterminate;
        }
    }, [masterIndeterminate]);

    useEffect(() => {
        if (visibleRowsCheckboxRef.current) {
            visibleRowsCheckboxRef.current.indeterminate =
                !allVisibleRowsChecked && someVisibleRowsChecked;
        }
    }, [allVisibleRowsChecked, someVisibleRowsChecked]);

    // Open native <dialog> as a modal in the top layer
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (!dialog.open) {
            dialog.showModal();
        }

        const handleClose = () => {
            dialog.returnValue = "";
            onClose();
        };

        const handleCancel = (event) => {
            if (isImporting) {
                event.preventDefault();
            }
        };

        dialog.addEventListener("close", handleClose);
        dialog.addEventListener("cancel", handleCancel);

        // Fallback light-dismiss only when native closedBy is unavailable
        let removeFallbackListeners = null;
        if (!("closedBy" in HTMLDialogElement.prototype)) {
            const isOutside = (event) => {
                const rect = dialog.getBoundingClientRect();
                return (
                    event.clientX < rect.left ||
                    event.clientX > rect.right ||
                    event.clientY < rect.top ||
                    event.clientY > rect.bottom
                );
            };

            const handlePointerDown = (event) => {
                pressedOutsideRef.current = isOutside(event);
            };

            const handlePointerUp = (event) => {
                if (!isImporting && pressedOutsideRef.current && isOutside(event)) {
                    dialog.close();
                }
                pressedOutsideRef.current = false;
            };

            dialog.addEventListener("pointerdown", handlePointerDown);
            dialog.addEventListener("pointerup", handlePointerUp);

            removeFallbackListeners = () => {
                dialog.removeEventListener("pointerdown", handlePointerDown);
                dialog.removeEventListener("pointerup", handlePointerUp);
            };
        }

        return () => {
            dialog.removeEventListener("close", handleClose);
            dialog.removeEventListener("cancel", handleCancel);
            if (removeFallbackListeners) {
                removeFallbackListeners();
            }
        };
    }, [isImporting, onClose]);

    const handleRequestClose = () => {
        if (isImporting) return;

        const dialog = dialogRef.current;
        if (dialog?.open) {
            dialog.close();
        } else {
            onClose();
        }
    };

    const canConfirm =
        !isImporting &&
        !isValidating &&
        courses.length > 0 &&
        Boolean(validation?.valid) &&
        blockedRowCount === 0;

    const modal = (
        <dialog
            ref={dialogRef}
            className="course-modal course-import-modal"
            aria-labelledby={titleId}
            closedby={isImporting ? "none" : "any"}
        >
            {/* =================================================
                HEADER
            ================================================= */}
            <div className="modal-header">
                <div>
                    <h1 id={titleId} className="import-modal-title">
                        Confirm CSV Import
                    </h1>
                    <p>
                        Review the parsed courses{fileName ? ` from ${fileName}` : ""} and server-side curriculum validation results, remove any blocked rows, then confirm.
                    </p>
                </div>

                <button
                    type="button"
                    className="modal-close"
                    onClick={handleRequestClose}
                    disabled={isImporting}
                    aria-label="Close import confirmation modal"
                >
                    <X size={20} />
                </button>
            </div>

            {/* =================================================
                BODY
            ================================================= */}
            <div className="course-modal-body import-modal-body">
                {/* SEARCH & STATUS FILTERS */}
                <div className="import-controls-section">
                    <div className="prerequisite-search import-modal-search">
                        <Search size={16} />
                        <input
                            type="search"
                            placeholder="Filter staged courses by code, name, department, or curriculum..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            disabled={isImporting}
                            aria-label="Filter staged courses"
                        />
                    </div>

                    <div className="import-filter-bar">
                        <div
                            className="course-view-toggle import-filter-tabs"
                            role="group"
                            aria-label="Filter staged courses by status"
                        >
                            {filterOptions.map((option) => (
                                <button
                                    key={option.id}
                                    type="button"
                                    className={activeFilter === option.id ? "active" : ""}
                                    aria-pressed={activeFilter === option.id}
                                    onClick={() => setActiveFilter(option.id)}
                                    disabled={isImporting}
                                >
                                    <span>{option.label}</span>
                                    <span
                                        className={`import-filter-count ${option.id}`}
                                    >
                                        {option.count}
                                    </span>
                                </button>
                            ))}
                        </div>

                        {removedCount > 0 && (
                            <div className="import-removed-actions">
                                <span className="import-stat-pill removed">
                                    <strong>{removedCount}</strong> Removed
                                </span>

                                <button
                                    type="button"
                                    className="import-restore-button"
                                    onClick={onRestoreAll}
                                    disabled={isImporting}
                                >
                                    <RotateCcw size={13} />
                                    Restore All
                                </button>
                            </div>
                        )}
                    </div>

                    {/* OPTIONAL AUTO-CREATE TOGGLE */}
                    <div
                        className={`import-autocreate-card ${autoCreateMissing ? "enabled" : hasMissingItems ? "attention" : ""}`}
                    >
                        <div className="import-autocreate-header">
                            <label
                                htmlFor={autoCreateId}
                                className="import-autocreate-toggle"
                            >
                                <input
                                    ref={masterCheckboxRef}
                                    id={autoCreateId}
                                    type="checkbox"
                                    checked={masterChecked}
                                    onChange={(event) =>
                                        onToggleAutoCreateMissing?.(event.target.checked)
                                    }
                                    disabled={isImporting || isValidating}
                                />
                                <span className="import-autocreate-copy">
                                    <strong>Auto-create missing items during import (Optional)</strong>
                                    <span>
                                        Check all or pick specific missing items and course rows below to include in auto-create. Unchecked items will not be auto-created.
                                    </span>
                                </span>
                            </label>

                            <span
                                className={`import-autocreate-badge ${autoCreateMissing ? "enabled" : hasMissingItems ? "attention" : "off"}`}
                            >
                                {masterChecked
                                    ? `All Included (${selectedAutoCreateRowSet.size}/${courses.length} rows)`
                                    : autoCreateMissing
                                        ? `Selected (${selectedAutoCreateRowSet.size}/${courses.length} rows)`
                                        : hasMissingItems
                                            ? "Missing items detected"
                                            : "Off"}
                            </span>
                        </div>

                        {hasMissingItems && (
                            <div className="import-autocreate-details">
                                {missingPrograms.length > 0 && (
                                    <div className="import-autocreate-group">
                                        <strong>Missing program{missingPrograms.length === 1 ? "" : "s"}:</strong>
                                        <div className="import-autocreate-checklist">
                                            {missingPrograms.map((programCode) => {
                                                const checked = selectedProgramsSet.has(programCode);
                                                return (
                                                    <label
                                                        key={programCode}
                                                        className={`import-autocreate-item-checkbox ${checked ? "checked" : ""}`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={(event) =>
                                                                onToggleAutoCreateItem?.(
                                                                    "programs",
                                                                    programCode,
                                                                    event.target.checked
                                                                )
                                                            }
                                                            disabled={isImporting || isValidating}
                                                        />
                                                        <span>{programCode}</span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {missingCurriculums.length > 0 && (
                                    <div className="import-autocreate-group">
                                        <strong>Missing curricul{missingCurriculums.length === 1 ? "um" : "a"}:</strong>
                                        <div className="import-autocreate-checklist">
                                            {missingCurriculums.map((curKey) => {
                                                const checked = selectedCurriculumsSet.has(curKey);
                                                return (
                                                    <label
                                                        key={curKey}
                                                        className={`import-autocreate-item-checkbox ${checked ? "checked" : ""}`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={(event) =>
                                                                onToggleAutoCreateItem?.(
                                                                    "curriculums",
                                                                    curKey,
                                                                    event.target.checked
                                                                )
                                                            }
                                                            disabled={isImporting || isValidating}
                                                        />
                                                        <span>{curKey}</span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {unreferencedCurriculums.length > 0 && (
                                    <div className="import-autocreate-group">
                                        <strong>Curricul{unreferencedCurriculums.length === 1 ? "um" : "a"} without approved course reference:</strong>
                                        <div className="import-autocreate-checklist">
                                            {unreferencedCurriculums.map((label) => {
                                                const checked = selectedUnreferencedSet.has(label);
                                                return (
                                                    <label
                                                        key={label}
                                                        className={`import-autocreate-item-checkbox ${checked ? "checked" : ""}`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={(event) =>
                                                                onToggleAutoCreateItem?.(
                                                                    "unreferencedCurriculums",
                                                                    label,
                                                                    event.target.checked
                                                                )
                                                            }
                                                            disabled={isImporting || isValidating}
                                                        />
                                                        <span>{label}</span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {missingPrerequisites.length > 0 && (
                                    <div className="import-autocreate-group">
                                        <strong>Missing prerequisite course{missingPrerequisites.length === 1 ? "" : "s"}:</strong>
                                        <div className="import-autocreate-checklist">
                                            {missingPrerequisites.map((prereqCode) => {
                                                const checked = selectedPrerequisitesSet.has(prereqCode);
                                                return (
                                                    <label
                                                        key={prereqCode}
                                                        className={`import-autocreate-item-checkbox ${checked ? "checked" : ""}`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={(event) =>
                                                                onToggleAutoCreateItem?.(
                                                                    "prerequisites",
                                                                    prereqCode,
                                                                    event.target.checked
                                                                )
                                                            }
                                                            disabled={isImporting || isValidating}
                                                        />
                                                        <span>{prereqCode}</span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                <div className="import-autocreate-hint">
                                    {autoCreateMissing
                                        ? "Checked items and checked rows will be included in auto-create when you click Confirm Import."
                                        : "Check any item above or any course row below to include it in auto-create, or remove blocked rows."}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* ERRORS / VALIDATION RESULTS / PREREQUISITE NOTICES */}
                {error && (
                    <div className="form-error import-modal-alert" role="alert">
                        {error}
                    </div>
                )}

                {courses.length > 0 && isValidating && (
                    <div className="import-validation-banner validating" role="status">
                        <Loader2 size={15} className="import-spin" />
                        <span>Validating queued curriculum assignments against approved references...</span>
                    </div>
                )}

                {courses.length > 0 && !isValidating && validation?.valid && blockedRowCount === 0 && (
                    <div className="import-validation-banner valid" role="status">
                        <CheckCircle2 size={15} />
                        <span>
                            All {courses.length} queued row{courses.length === 1 ? "" : "s"} passed curriculum validation and {courses.length === 1 ? "is" : "are"} ready to import.
                        </span>
                    </div>
                )}

                {courses.length > 0 && !isValidating && blockedRowCount > 0 && (
                    <details className="import-validation-panel">
                        <summary className="import-validation-panel-header" role="alert">
                            <span className="import-validation-header-title">
                                <AlertTriangle size={16} />
                                <strong>
                                    {blockedRowCount} row{blockedRowCount === 1 ? "" : "s"} blocked by validation — {!autoCreateMissing && hasMissingItems ? "enable Auto-Create Missing above, " : ""}remove blocked row{blockedRowCount === 1 ? "" : "s"}, or fix the CSV before confirming.
                                </strong>
                            </span>

                            <span className="import-validation-toggle-pill">
                                <ChevronDown size={14} className="import-validation-chevron" />
                                <span className="import-toggle-hide">Hide</span>
                                <span className="import-toggle-show">Show</span>
                            </span>
                        </summary>

                        <ul className="import-validation-list">
                            {validationErrors.map((rowError) => {
                                const details = Array.isArray(rowError.details) && rowError.details.length > 0
                                    ? rowError.details
                                    : (rowError.issues || []).map((issue) => ({
                                        row: rowError.row,
                                        code: rowError.code,
                                        curriculumRef: null,
                                        resolvedCurriculum: null,
                                        submittedPlacement: null,
                                        expectedPlacement: null,
                                        reason: issue
                                    }));

                                return details.map((detail, detailIndex) => (
                                    <li
                                        key={`${rowError.row}-${detailIndex}`}
                                        className="import-validation-item"
                                    >
                                        <div className="import-validation-item-meta">
                                            <span className="import-validation-row-tag">
                                                Row {detail.row ?? rowError.row}
                                            </span>
                                            <strong className="import-validation-code">
                                                {detail.code || rowError.code || "Missing Code"}
                                            </strong>
                                            {(detail.resolvedCurriculum || detail.curriculumRef) && (
                                                <span className="import-validation-ref">
                                                    Curriculum: {detail.resolvedCurriculum || detail.curriculumRef}
                                                    {detail.resolvedCurriculum &&
                                                        detail.curriculumRef &&
                                                        !detail.resolvedCurriculum.toUpperCase().includes(detail.curriculumRef.toUpperCase())
                                                        ? ` (${detail.curriculumRef})`
                                                        : ""}
                                                </span>
                                            )}
                                            {detail.submittedPlacement && (
                                                <span className="import-validation-placement">
                                                    Submitted: {detail.submittedPlacement}
                                                </span>
                                            )}
                                            {detail.expectedPlacement && (
                                                <span className="import-validation-expected">
                                                    Expected: {detail.expectedPlacement}
                                                </span>
                                            )}
                                        </div>
                                        <div className="import-validation-reason">
                                            {detail.reason}
                                        </div>
                                    </li>
                                ));
                            })}
                        </ul>
                    </details>
                )}

                {/* STAGED COURSES TABLE */}
                {courses.length === 0 ? (
                    <div className="selected-prerequisites-empty import-empty-state">
                        All courses have been removed from the import list. Restore items or cancel to close.
                    </div>
                ) : filteredCourses.length === 0 ? (
                    <div className="selected-prerequisites-empty import-empty-state">
                        <span>
                            {search.trim() && activeFilter !== "all"
                                ? `No ${activeFilterLabel.toLowerCase()} courses match "${search}".`
                                : search.trim()
                                    ? `No staged courses match "${search}".`
                                    : `No staged courses in "${activeFilterLabel}".`}
                        </span>
                        {(activeFilter !== "all" || search.trim()) && (
                            <button
                                type="button"
                                className="import-restore-button import-clear-filter-button"
                                onClick={() => {
                                    setActiveFilter("all");
                                    setSearch("");
                                }}
                                disabled={isImporting}
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div
                        tabIndex={0}
                        role="region"
                        aria-labelledby={tableCaptionId}
                        className="import-table-wrapper"
                    >
                        <table className="import-preview-table">
                            <caption id={tableCaptionId} className="sr-only">
                                Courses staged for CSV import
                            </caption>

                            <thead>
                                <tr>
                                    <th scope="col">COURSE CODE</th>
                                    <th scope="col">ROW</th>
                                    <th scope="col">
                                        <label className="import-table-checkbox-header">
                                            <input
                                                ref={visibleRowsCheckboxRef}
                                                type="checkbox"
                                                checked={allVisibleRowsChecked}
                                                onChange={(event) =>
                                                    onToggleAutoCreateRowsBatch?.(
                                                        visibleRowNumbers,
                                                        event.target.checked
                                                    )
                                                }
                                                disabled={isImporting || isValidating || visibleRowNumbers.length === 0}
                                                aria-label="Toggle auto-create for all visible rows"
                                            />
                                            <span>AUTO-CREATE</span>
                                        </label>
                                    </th>
                                    <th scope="col">STATUS</th>
                                    <th scope="col">COURSE NAME</th>
                                    <th scope="col">DEPARTMENT</th>
                                    <th scope="col">CATEGORY</th>
                                    <th scope="col">UNITS / HRS</th>
                                    <th scope="col">ACTION</th>
                                    <th scope="col">CURRICULUM ASSIGNMENTS</th>
                                    <th scope="col">PREREQUISITES</th>
                                    <th scope="col">REMOVE</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredCourses.map(({ course, originalIndex, csvRow }) => {
                                    const code = course.code?.trim().toUpperCase() || "";
                                    const isExisting = existingCodeSet.has(code);
                                    const rowValidation = rowValidationMap.get(csvRow);
                                    const isBlocked = rowValidation?.status === "blocked";
                                    const rowDetails = rowValidation?.details || [];
                                    const isRowChecked = selectedAutoCreateRowSet.has(csvRow);

                                    return (
                                        <tr
                                            key={`${code}-${csvRow}-${originalIndex}`}
                                            className={isBlocked ? "import-row-blocked" : ""}
                                        >
                                            <th scope="row">
                                                <strong>{code || "—"}</strong>
                                            </th>

                                            <td className="import-numeric-cell">
                                                Row {csvRow}
                                            </td>

                                            <td className="import-row-checkbox-cell">
                                                <label className="import-row-checkbox-label">
                                                    <input
                                                        type="checkbox"
                                                        checked={isRowChecked}
                                                        onChange={(event) =>
                                                            onToggleAutoCreateRow?.(
                                                                csvRow,
                                                                event.target.checked
                                                            )
                                                        }
                                                        disabled={isImporting || isValidating}
                                                        aria-label={`Include row ${csvRow} ${code || ""} in auto-create`}
                                                    />
                                                    <span>
                                                        {isRowChecked ? "Include" : "Exclude"}
                                                    </span>
                                                </label>
                                            </td>

                                            <td>
                                                {isValidating ? (
                                                    <span className="import-status-badge validating">
                                                        Checking...
                                                    </span>
                                                ) : isBlocked ? (
                                                    <span className="import-status-badge blocked">
                                                        Blocked
                                                    </span>
                                                ) : validation ? (
                                                    <span className="import-status-badge valid">
                                                        Valid
                                                    </span>
                                                ) : (
                                                    <span className="import-status-badge validating">
                                                        Pending
                                                    </span>
                                                )}
                                            </td>

                                            <td className="import-name-cell">{course.name}</td>

                                            <td className="import-department-cell">{course.department}</td>

                                            <td>
                                                <span
                                                    className={`course-category ${course.category?.toLowerCase()}`}
                                                >
                                                    {getCategoryLabel(course.category)}
                                                </span>
                                            </td>

                                            <td className="import-numeric-cell">
                                                {course.units}u ({course.lectureHours}/{course.laboratoryHours})
                                            </td>

                                            <td>
                                                <span
                                                    className={`import-action-badge ${isExisting ? "existing" : "new"}`}
                                                >
                                                    {isExisting ? "Link Existing" : "New"}
                                                </span>
                                            </td>

                                            <td className="import-assignments-cell">
                                                <div>{course.curriculumAssignments}</div>
                                                {isBlocked && rowDetails.length > 0 && (
                                                    <div className="import-row-issues">
                                                        {rowDetails.map((detail, detailIdx) => (
                                                            <div
                                                                key={detailIdx}
                                                                className="import-row-issue-line"
                                                            >
                                                                <span>{detail.reason}</span>
                                                                {detail.expectedPlacement && (
                                                                    <strong>
                                                                        {" "}Expected: {detail.expectedPlacement}
                                                                    </strong>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </td>

                                            <td className="import-prereq-cell">
                                                {course.prerequisiteCodes || "None"}
                                            </td>

                                            <td className="import-remove-cell">
                                                <button
                                                    type="button"
                                                    className="prerequisite-remove-button"
                                                    onClick={() => onRemoveCourse(originalIndex)}
                                                    disabled={isImporting}
                                                    aria-label={`Remove row ${csvRow} ${code} from import list`}
                                                    title={`Remove Row ${csvRow} (${code})`}
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* =================================================
                FOOTER
            ================================================= */}
            <div className="modal-footer import-modal-footer">
                <span className="import-footer-note">
                    {courses.length === 0
                        ? "No courses selected for import"
                        : isValidating
                            ? `Validating ${courses.length} queued course(s)...`
                            : blockedRowCount > 0
                                ? `Showing ${filteredCourses.length} of ${courses.length} course(s) (${blockedRowCount} blocked)`
                                : `Showing ${filteredCourses.length} of ${courses.length} course(s) ready to import`}
                </span>

                <div className="import-footer-actions">
                    <button
                        type="button"
                        className="modal-cancel"
                        onClick={handleRequestClose}
                        disabled={isImporting}
                        autoFocus
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="modal-submit"
                        onClick={onConfirm}
                        disabled={!canConfirm}
                    >
                        {isImporting
                            ? "Importing..."
                            : isValidating
                                ? "Validating..."
                                : `Confirm Import (${courses.length})`}
                    </button>
                </div>
            </div>
        </dialog>
    );

    return createPortal(modal, document.body);
}

export default ImportCoursesModal;
