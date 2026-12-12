import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { updateProgram } from "../../../services/programService";
import {
    sanitizeCodeInput,
    sanitizeTextInput
} from "../../../utils/sanitizeInput";

function EditProgramModal({
    program,
    onClose,
    onUpdated
}) {

    const departments = [
        "ICT and Engineering",
        "Business Management",
        "General Education",
        "Criminology",
        "TMHM"
    ];

    const [formData, setFormData] = useState({
        name: "",
        code: "",
        department: ""
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!program) {
            return;
        }

        setFormData({
            name: program.name || "",
            code: program.code || "",
            department: program.department || ""
        });

        setError("");
    }, [program]);

    const handleChange = (event) => {
        const {
            name,
            value
        } = event.target;

        const sanitizedValue =
            name === "code"
                ? sanitizeCodeInput(value)
                : name === "name"
                    ? sanitizeTextInput(value)
                    : value;

        setFormData((previous) => ({
            ...previous,
            [name]: sanitizedValue
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");

        if (!formData.name.trim()) {
            setError("Program name is required.");
            return;
        }

        if (!formData.code.trim()) {
            setError("Program code is required.");
            return;
        }

        if (!formData.department) {
            setError("Department is required.");
            return;
        }

        try {
            setLoading(true);

            const updatedProgram =
                await updateProgram(program.id, {
                    name: formData.name,
                    code: formData.code,
                    department: formData.department
                });

            onUpdated(updatedProgram);
        } catch (error) {
            console.error(
                "Failed to update program:",
                error
            );

            setError(
                error?.message ||
                "Failed to update program."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay">

            <div className="program-edit-modal">

                {/* =====================================================
                    HEADER
                ===================================================== */}

                <div className="modal-header">

                    <div>

                        <h2>
                            Edit Program
                        </h2>

                        <p>
                            Update the details of this
                            academic program.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        disabled={loading}
                    >
                        <X size={24} />
                    </button>

                </div>


                {/* =====================================================
                    FORM
                ===================================================== */}

                <form onSubmit={handleSubmit}>

                    <div className="modal-body">

                        <div className="program-edit-form-grid">

                            {/* PROGRAM CODE */}

                            <div className="form-group">

                                <label>
                                    PROGRAM CODE
                                </label>

                                <input
                                    name="code"
                                    type="text"
                                    value={
                                        formData.code
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    placeholder="e.g. BSIT"
                                    disabled={loading}
                                />

                            </div>


                            {/* PROGRAM NAME */}

                            <div className="form-group">

                                <label>
                                    PROGRAM NAME
                                </label>

                                <input
                                    name="name"
                                    type="text"
                                    value={
                                        formData.name
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    placeholder="e.g. Bachelor of Science in Information Technology"
                                    disabled={loading}
                                />

                            </div>

                            {/* DEPARTMENT */}

                            <div className="form-group">

                                <label>
                                    DEPARTMENT
                                </label>

                                <select
                                    name="department"
                                    value={formData.department}
                                    onChange={handleChange}
                                    disabled={loading}
                                    required
                                >
                                    <option value="">
                                        Select Department
                                    </option>

                                    {departments.map((department) => (
                                        <option
                                            key={department}
                                            value={department}
                                        >
                                            {department}
                                        </option>
                                    ))}

                                </select>

                            </div>
                        </div>


                        {error && (
                            <div className="form-error">
                                {error}
                            </div>
                        )}

                    </div>


                    {/* =====================================================
                        FOOTER
                    ===================================================== */}

                    <div className="modal-footer">

                        <button
                            type="button"
                            className="modal-cancel"
                            onClick={onClose}
                            disabled={loading}
                        >
                            CANCEL
                        </button>

                        <button
                            type="submit"
                            className="modal-submit"
                            disabled={loading}
                        >
                            {loading
                                ? "SAVING..."
                                : "SAVE CHANGES"}
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
}

export default EditProgramModal;