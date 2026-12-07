import {
    useEffect,
    useState
} from "react";

import {
    X,
    Plus,
    Pencil,
    Trash2
} from "lucide-react";

import {
    getSectionsByProgram,
    deleteSection
} from "../../../services/sectionService";

import AddSectionModal
    from "./AddSectionModal";


function ProgramSectionsModal({
    program,
    onClose
}) {

    const [sections, setSections] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [showAddModal, setShowAddModal] =
        useState(false);


    // ========================================================
    // LOAD SECTIONS
    // ========================================================

    useEffect(() => {

        loadSections();

    }, [program.id]);


    const loadSections =
        async () => {

            try {

                setLoading(true);

                setError("");

                const data =
                    await getSectionsByProgram(
                        program.id
                    );

                setSections(data);

            } catch (error) {

                console.error(error);

                setError(
                    error.message ||
                    "Failed to load sections."
                );

            } finally {

                setLoading(false);

            }

        };


    // ========================================================
    // SECTION CREATED
    // ========================================================

    const handleSectionCreated =
        (section) => {

            setSections(
                (previous) => [
                    ...previous,
                    section
                ].sort(
                    (a, b) =>
                        a.yearLevel -
                        b.yearLevel ||
                        a.name.localeCompare(
                            b.name
                        )
                )
            );

            setShowAddModal(false);

        };


    // ========================================================
    // DELETE
    // ========================================================

    const handleDelete =
        async (section) => {

            const confirmed =
                window.confirm(
                    `Delete ${section.name}?`
                );

            if (!confirmed) {
                return;
            }


            try {

                await deleteSection(
                    section.id
                );

                setSections(
                    (previous) =>
                        previous.filter(
                            (item) =>
                                item.id !==
                                section.id
                        )
                );

            } catch (error) {

                console.error(error);

                setError(
                    error.message ||
                    "Failed to delete section."
                );

            }

        };


    const getYearLabel =
        (yearLevel) => {

            const labels = {

                1: "1st Year",
                2: "2nd Year",
                3: "3rd Year",
                4: "4th Year"

            };

            return (
                labels[yearLevel] ||
                `${yearLevel}th Year`
            );

        };


    return (

        <div className="modal-overlay">

            <div className="program-sections-modal">


                {/* =================================================
                    HEADER
                ================================================= */}

                <div className="modal-header">

                    <div>

                        <h2>
                            {program.name}
                        </h2>

                        <p>
                            {program.code} • Sections
                        </p>

                    </div>


                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                    >
                        <X size={24} />
                    </button>

                </div>


                {/* =================================================
                    BODY
                ================================================= */}

                <div className="modal-body">

                    <div className="sections-header">

                        <div>

                            <h3>
                                Sections
                            </h3>

                            <span>
                                {sections.length} section
                                {sections.length !== 1
                                    ? "s"
                                    : ""}
                            </span>

                        </div>


                        <button
                            className="primary-button"
                            onClick={() =>
                                setShowAddModal(
                                    true
                                )
                            }
                        >

                            <Plus size={17} />

                            Add Section

                        </button>

                    </div>


                    {error && (

                        <div className="form-error">
                            {error}
                        </div>

                    )}


                    {loading ? (

                        <div className="page-loading">
                            Loading sections...
                        </div>

                    ) : sections.length === 0 ? (

                        <div className="section-empty">

                            <h3>
                                No sections found
                            </h3>

                            <p>
                                Add a section to this
                                program to get started.
                            </p>

                        </div>

                    ) : (

                        <div className="section-table-wrapper">

                            <table className="section-table">

                                <thead>

                                    <tr>

                                        <th>
                                            SECTION
                                        </th>

                                        <th>
                                            YEAR LEVEL
                                        </th>

                                        <th>
                                            SCHEDULES
                                        </th>

                                        <th>
                                            ACTIONS
                                        </th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {sections.map(
                                        (section) => (

                                            <tr
                                                key={
                                                    section.id
                                                }
                                            >

                                                <td>

                                                    <strong>
                                                        {
                                                            section.name
                                                        }
                                                    </strong>

                                                </td>


                                                <td>

                                                    {
                                                        getYearLabel(
                                                            section.yearLevel
                                                        )
                                                    }

                                                </td>


                                                <td>

                                                    {
                                                        section
                                                            ._count
                                                            ?.schedules ??
                                                        0
                                                    }

                                                </td>


                                                <td>

                                                    <div className="section-actions">

                                                        <button
                                                            className="table-icon-button"
                                                            title="Edit"
                                                        >
                                                            <Pencil
                                                                size={17}
                                                            />
                                                        </button>


                                                        <button
                                                            className="table-icon-button danger-icon"
                                                            title="Delete"
                                                            onClick={() =>
                                                                handleDelete(
                                                                    section
                                                                )
                                                            }
                                                        >
                                                            <Trash2
                                                                size={17}
                                                            />
                                                        </button>

                                                    </div>

                                                </td>

                                            </tr>

                                        )
                                    )}

                                </tbody>

                            </table>

                        </div>

                    )}

                </div>


                {/* =================================================
                    FOOTER
                ================================================= */}

                <div className="modal-footer">

                    <button
                        type="button"
                        className="modal-cancel"
                        onClick={onClose}
                    >
                        CLOSE
                    </button>

                </div>


                {/* =================================================
                    ADD SECTION
                ================================================= */}

                {showAddModal && (

                    <AddSectionModal

                        program={program}

                        onClose={() =>
                            setShowAddModal(
                                false
                            )
                        }

                        onCreated={
                            handleSectionCreated
                        }

                    />

                )}

            </div>

        </div>

    );

}


export default ProgramSectionsModal;