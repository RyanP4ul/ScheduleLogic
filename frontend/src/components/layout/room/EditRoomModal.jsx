import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { updateRoom } from "../../../services/roomService";
import { sanitizeTextInput } from "../../../utils/sanitizeInput";

const CLASSIFICATIONS = [
    {
        value: "LECTURE_ROOM",
        label: "Lecture Room"
    },
    {
        value: "COMPUTER_LAB",
        label: "Computer Laboratory"
    },
    {
        value: "PHYSICS_ROOM",
        label: "Physics Room"
    },
    {
        value: "KITCHEN",
        label: "Kitchen"
    }
];

const STATUSES = [
    {
        value: "READY",
        label: "Ready"
    },
    {
        value: "IN_USE",
        label: "In-Use"
    },
    {
        value: "MAINTENANCE",
        label: "Maintenance"
    },
    {
        value: "RESERVED",
        label: "Reserved"
    }
];

function EditRoomModal({
    room,
    buildings,
    onClose,
    onUpdated
}) {
    const [formData, setFormData] = useState({
        name: "",
        classification: "LECTURE_ROOM",
        floor: "",
        buildingId: "",
        capacity: "",
        status: "READY",
        hasTelevision: false,
        hasProjector: false,
        hasProjectorRemote: false
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // ========================================================
    // LOAD ROOM DATA
    // ========================================================

    useEffect(() => {
        if (!room) {
            return;
        }

        setFormData({
            name: room.name || "",
            classification:
                room.classification ||
                "LECTURE_ROOM",
            floor:
                room.floor !== undefined &&
                    room.floor !== null
                    ? String(room.floor)
                    : "",
            buildingId:
                room.buildingId !== undefined &&
                    room.buildingId !== null
                    ? String(room.buildingId)
                    : "",
            capacity:
                room.capacity !== undefined &&
                    room.capacity !== null
                    ? String(room.capacity)
                    : "",
            status:
                room.status || "READY",

            hasTelevision:
                room.hasTelevision ?? false,

            hasProjector:
                room.hasProjector ?? false,

            hasProjectorRemote:
                room.hasProjectorRemote ?? false
        });

        setError("");
    }, [room]);

    // ========================================================
    // SELECTED BUILDING
    // ========================================================

    const selectedBuilding =
        buildings.find(
            (building) =>
                Number(building.id) ===
                Number(formData.buildingId)
        );

    // ========================================================
    // HANDLE CHANGE
    // ========================================================

    const handleChange = (event) => {
        const {
            name,
            value
        } = event.target;

        const sanitizedValue =
            name === "name"
                ? sanitizeTextInput(value)
                : value;

        setFormData(
            (previous) => ({
                ...previous,
                [name]: sanitizedValue
            })
        );
    };

    const handleCheckbox = (event) => {
        const { name, checked } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: checked
        }));
    };

    // ========================================================
    // BUILDING CHANGE
    // ========================================================

    const handleBuildingChange = (event) => {
        const value =
            event.target.value;

        setFormData(
            (previous) => ({
                ...previous,
                buildingId: value,
                floor: ""
            })
        );
    };

    // ========================================================
    // SUBMIT
    // ========================================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");

        if (!formData.name.trim()) {
            setError(
                "Room name is required."
            );
            return;
        }

        if (!formData.buildingId) {
            setError(
                "Please select a building."
            );
            return;
        }

        if (!formData.floor) {
            setError(
                "Please select a floor."
            );
            return;
        }

        if (
            selectedBuilding &&
            Number(formData.floor) >
            selectedBuilding.floors
        ) {
            setError(
                `This building only has ${selectedBuilding.floors} floor(s).`
            );
            return;
        }

        if (
            !formData.capacity ||
            Number(formData.capacity) <= 0
        ) {
            setError(
                "Please enter a valid capacity."
            );
            return;
        }

        try {
            setLoading(true);

            const updatedRoom =
                await updateRoom(
                    room.id,
                    {
                        name:
                            formData.name
                                .trim(),

                        classification:
                            formData.classification,

                        floor:
                            Number(
                                formData.floor
                            ),

                        buildingId:
                            Number(
                                formData.buildingId
                            ),

                        capacity:
                            Number(
                                formData.capacity
                            ),

                        status:
                            formData.status,

                        hasTelevision:
                            formData.hasTelevision,

                        hasProjector:
                            formData.hasProjector,

                        hasProjectorRemote:
                            formData.hasProjectorRemote
                    }
                );

            onUpdated(updatedRoom);
            onClose();

        } catch (error) {
            console.error(error);

            setError(
                error.message ||
                "Failed to update room."
            );
        } finally {
            setLoading(false);
        }
    };

    // ========================================================
    // RENDER
    // ========================================================

    return (
        <div className="modal-overlay">

            <div className="room-modal">

                <div className="modal-header">

                    <div>
                        <h2>
                            Edit Room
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

                <form
                    onSubmit={handleSubmit}
                >

                    <div className="modal-body">

                        <div className="room-form-grid">

                            {/* ROOM NAME */}

                            <div className="form-group">

                                <label>
                                    ROOM NAME
                                </label>

                                <input
                                    name="name"
                                    value={
                                        formData.name
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    placeholder="e.g., Computer Laboratory 2"
                                    disabled={
                                        loading
                                    }
                                />

                            </div>


                            {/* CLASSIFICATION */}

                            <div className="form-group">

                                <label>
                                    ROOM CLASSIFICATION
                                </label>

                                <select
                                    name="classification"
                                    value={
                                        formData.classification
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={
                                        loading
                                    }
                                >

                                    {CLASSIFICATIONS.map(
                                        (item) => (
                                            <option
                                                key={
                                                    item.value
                                                }
                                                value={
                                                    item.value
                                                }
                                            >
                                                {
                                                    item.label
                                                }
                                            </option>
                                        )
                                    )}

                                </select>

                            </div>

                            {/* FLOOR */}

                            <div className="form-group">

                                <label>
                                    FLOOR LEVEL
                                </label>

                                <select
                                    name="floor"
                                    value={
                                        formData.floor
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={
                                        loading ||
                                        !selectedBuilding
                                    }
                                >

                                    <option value="">
                                        Select Floor
                                    </option>

                                    {selectedBuilding &&
                                        Array.from(
                                            {
                                                length:
                                                    selectedBuilding.floors
                                            },
                                            (_, index) => (
                                                <option
                                                    key={
                                                        index + 1
                                                    }
                                                    value={
                                                        index + 1
                                                    }
                                                >
                                                    {index + 1}
                                                    {index === 0
                                                        ? "st"
                                                        : index === 1
                                                            ? "nd"
                                                            : index === 2
                                                                ? "rd"
                                                                : "th"}{" "}
                                                    Floor
                                                </option>
                                            )
                                        )}

                                </select>

                            </div>


                            {/* BUILDING */}

                            <div className="form-group">

                                <label>
                                    BUILDING
                                </label>

                                <select
                                    name="buildingId"
                                    value={
                                        formData.buildingId
                                    }
                                    onChange={
                                        handleBuildingChange
                                    }
                                    disabled={
                                        loading
                                    }
                                >

                                    <option value="">
                                        Select Building
                                    </option>

                                    {buildings.map(
                                        (building) => (
                                            <option
                                                key={
                                                    building.id
                                                }
                                                value={
                                                    building.id
                                                }
                                            >
                                                {
                                                    building.name
                                                }
                                            </option>
                                        )
                                    )}

                                </select>

                            </div>


                            {/* STATUS */}

                            <div className="form-group">

                                <label>
                                    STATUS
                                </label>

                                <select
                                    name="status"
                                    value={
                                        formData.status
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={
                                        loading
                                    }
                                >

                                    {STATUSES.map(
                                        (item) => (
                                            <option
                                                key={
                                                    item.value
                                                }
                                                value={
                                                    item.value
                                                }
                                            >
                                                {
                                                    item.label
                                                }
                                            </option>
                                        )
                                    )}

                                </select>

                            </div>


                            {/* CAPACITY */}

                            <div className="form-group">

                                <label>
                                    CAPACITY
                                </label>

                                <input
                                    name="capacity"
                                    type="number"
                                    min="1"
                                    value={
                                        formData.capacity
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={
                                        loading
                                    }
                                />

                            </div>

                            {/* ROOM FACILITIES */}


                            <div className="room-checkboxes">

                                <h3>Inclusion</h3>

                                <label>
                                    <input
                                        type="checkbox"
                                        name="hasTelevision"
                                        checked={formData.hasTelevision}
                                        onChange={handleCheckbox}
                                        disabled={loading}
                                    />

                                    <span>Television</span>
                                </label>

                                <label>
                                    <input
                                        type="checkbox"
                                        name="hasProjector"
                                        checked={formData.hasProjector}
                                        onChange={handleCheckbox}
                                        disabled={loading}
                                    />

                                    <span>Projector</span>
                                </label>

                                <label>
                                    <input
                                        type="checkbox"
                                        name="hasProjectorRemote"
                                        checked={formData.hasProjectorRemote}
                                        onChange={handleCheckbox}
                                        disabled={loading}
                                    />

                                    <span>Projector Remote</span>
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
                            disabled={
                                loading
                            }
                        >
                            CANCEL
                        </button>

                        <button
                            type="submit"
                            className="modal-submit"
                            disabled={
                                loading
                            }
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

export default EditRoomModal;