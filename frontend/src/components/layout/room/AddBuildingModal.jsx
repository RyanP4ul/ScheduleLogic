import { useState } from "react";
import { X } from "lucide-react";
import { createBuilding } from "../../../services/buildingService";
import { sanitizeTextInput } from "../../../utils/sanitizeInput";

function AddBuildingModal({
    onClose,
    onCreated
}) {
    const [formData, setFormData] = useState({
        name: "",
        otherName: "",
        floors: "",
        lanReady: false
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (event) => {
        const { name, value } = event.target;

        const sanitizedValue =
            name === "name" || name === "otherName"
                ? sanitizeTextInput(value)
                : value;

        setFormData((previous) => ({
            ...previous,
            [name]: sanitizedValue
        }));
    };

    const handleCheckbox = (event) => {
        const { name, checked } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: checked
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");

        if (!formData.name.trim()) {
            setError("Building name is required.");
            return;
        }

        if (
            !formData.floors ||
            Number(formData.floors) <= 0
        ) {
            setError("Please enter a valid number of floors.");
            return;
        }

        try {
            setLoading(true);

            const building =
                await createBuilding({
                    name: formData.name.trim(),

                    otherName:
                        formData.otherName.trim() || null,

                    floors:
                        Number(formData.floors),

                    lanReady:
                        formData.lanReady
                });

            onCreated(building);
            onClose();

        } catch (error) {
            console.error(error);

            setError(
                error.message ||
                "Failed to create building."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay">

            <div className="room-modal">

                <div className="modal-header">

                    <div>
                        <h2>
                            Add New Building
                        </h2>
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

                <form onSubmit={handleSubmit}>

                    <div className="modal-body">

                        <div className="room-form-grid">

                            <div className="form-group">

                                <label>
                                    BUILDING NAME
                                </label>

                                <input
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="e.g., New Building"
                                    disabled={loading}
                                />

                            </div>

                            <div className="form-group">

                                <label>
                                    OTHER NAME
                                </label>

                                <input
                                    name="otherName"
                                    value={formData.otherName}
                                    onChange={handleChange}
                                    placeholder="Optional"
                                    disabled={loading}
                                />

                            </div>

                            <div className="form-group">

                                <label>
                                    FLOORS
                                </label>

                                <input
                                    name="floors"
                                    type="number"
                                    min="1"
                                    value={formData.floors}
                                    onChange={handleChange}
                                    placeholder="e.g., 3"
                                    disabled={loading}
                                />

                            </div>

                            <div className="room-checkboxes">

                                <label>
                                    <input
                                        type="checkbox"
                                        name="lanReady"
                                        checked={formData.lanReady}
                                        onChange={handleCheckbox}
                                        disabled={loading}
                                    />

                                    <span>
                                        LAN Ready
                                    </span>
                                </label>

                            </div>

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
                                : "ADD BUILDING"}
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
}

export default AddBuildingModal;