import { useState } from "react";
import { X } from "lucide-react";

import {
    createProgram
} from "../../../services/programService";
import {
    sanitizeCodeInput,
    sanitizeTextInput
} from "../../../utils/sanitizeInput";


function AddProgramModal({
    onClose,
    onCreated
}) {

    const departments = [
        "ICT and Engineering",
        "Business Management",
        "General Education",
        "Criminology",
        "TMHM"
    ];

    const [formData, setFormData] =
        useState({
            name: "",
            code: "",
            department: ""
        });

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");


    const handleChange =
        (event) => {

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

            setFormData(
                (previous) => ({
                    ...previous,
                    [name]: sanitizedValue
                })
            );

        };


    const handleSubmit =
        async (event) => {

            event.preventDefault();

            setError("");

            if (!formData.name.trim()) {

                setError(
                    "Program name is required."
                );

                return;
            }

            if (!formData.code.trim()) {

                setError(
                    "Program code is required."
                );

                return;
            }

            // ADD THIS VALIDATION
            if (!formData.department) {

                setError(
                    "Department is required."
                );

                return;
            }

            try {

                setLoading(true);

                const program =
                    await createProgram({
                        name: formData.name,
                        code: formData.code,
                        department: formData.department
                    });

                onCreated(program);

                onClose();

            } catch (error) {

                console.error(error);

                setError(
                    error.message ||
                    "Failed to create program."
                );

            } finally {

                setLoading(false);

            }

        };


    return (

        <div className="modal-overlay">

            <div className="program-modal">

                <div className="modal-header">

                    <h2>
                        Add New Program
                    </h2>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        disabled={loading}
                    >
                        <X size={24} />
                    </button>

                </div>


                <form
                    onSubmit={handleSubmit}
                >

                    <div className="modal-body">

                        <div className="program-form-grid">


                            <div className="form-group">

                                <label>
                                    PROGRAM NAME
                                </label>

                                <input
                                    name="name"
                                    value={
                                        formData.name
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    placeholder="e.g., BS In Information Technology"
                                    disabled={loading}
                                />

                            </div>


                            <div className="form-group">

                                <label>
                                    PROGRAM CODE
                                </label>

                                <input
                                    name="code"
                                    value={
                                        formData.code
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    placeholder="e.g., BSIT"
                                    disabled={loading}
                                />

                            </div>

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


                        <div className="program-curriculum-notice">

                            <span>
                                Curriculum can be added after
                                creating the program.
                            </span>

                        </div>


                        {error && (

                            <div className="form-error">
                                {error}
                            </div>

                        )}

                    </div>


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
                                : "ADD PROGRAM"}
                        </button>

                    </div>

                </form>

            </div>

        </div>

    );

}


export default AddProgramModal;