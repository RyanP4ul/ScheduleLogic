import {
    useEffect,
    useMemo,
    useState
} from "react";
import {
    Search,
    DoorOpen,
    Users,
    MapPin,
    LayoutGrid,
    List
} from "lucide-react";
import "../../styles/programHead/roomManagement.css";
import {
    getRooms
} from "../../services/roomService";
import lectureRoomImage from "../../assets/lecture-room.jpg";
import computerLabImage from "../../assets/computer-lab.jpg";
import kitchenFacilityImage from "../../assets/kitchen-facility.png";

// ============================================================
// LABELS
// ============================================================

const classificationLabels = {
    LECTURE_ROOM: "Lecture Room",
    COMPUTER_LAB: "Computer Lab",
    KITCHEN_FACILITY: "Kitchen Facility",
    OTHER: "Other"
};

const classificationImages = {
    LECTURE_ROOM: lectureRoomImage,
    COMPUTER_LAB: computerLabImage,
    KITCHEN_FACILITY: kitchenFacilityImage,
    OTHER: lectureRoomImage
};

const statusLabels = {
    READY: "Available",
    IN_USE: "Occupied",
    MAINTENANCE: "Maintenance",
    RESERVED: "Reserved"
};


// ============================================================
// HELPERS
// ============================================================

const getStatusClass = (status) => {

    switch (status) {

        case "READY":
            return "available";

        case "IN_USE":
            return "occupied";

        case "MAINTENANCE":
            return "maintenance";

        case "RESERVED":
            return "reserved";

        default:
            return "available";
    }
};


const getStatusLabel = (status) => {

    return (
        statusLabels[status] ||
        "Unknown"
    );
};

const getClassificationLabel = (
    classification
) => {

    return (
        classificationLabels[classification] ||
        "Unknown"
    );
};


const getRoomFacilities = (room) => {
    return [
        room.building?.lanReady && "LAN Ready",
        room.hasTelevision && "Television",
        room.hasProjector && "Projector",
        room.hasProjectorRemote && "Projector Remote"
    ].filter(Boolean);
};


// ============================================================
// COMPONENT
// ============================================================

function RoomManagement() {

    const [rooms, setRooms] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [buildingFilter, setBuildingFilter] =
        useState("ALL");

    const [classificationFilter, setClassificationFilter] =
        useState("ALL");

    const [floorFilter, setFloorFilter] =
        useState("ALL");

    const [search, setSearch] =
        useState("");

    const [viewMode, setViewMode] = useState("grid");

    // ========================================================
    // LOAD ROOMS
    // ========================================================

    useEffect(() => {

        const loadRooms = async () => {

            try {

                setLoading(true);
                setError("");

                const data =
                    await getRooms();

                setRooms(
                    Array.isArray(data)
                        ? data
                        : []
                );

            } catch (error) {

                console.error(
                    "Failed to load rooms:",
                    error
                );

                setError(
                    error.message ||
                    "Failed to load rooms."
                );

            } finally {

                setLoading(false);

            }

        };


        loadRooms();

    }, []);


    // ========================================================
    // BUILDINGS
    // ========================================================

    const buildings = useMemo(() => {

        const buildingMap =
            new Map();

        rooms.forEach((room) => {

            if (
                room.buildingId &&
                room.building?.name
            ) {

                buildingMap.set(
                    room.buildingId,
                    room.building.name
                );

            }

        });


        return Array.from(
            buildingMap.entries()
        )
            .map(
                ([id, name]) => ({
                    id,
                    name
                })
            )
            .sort(
                (a, b) =>
                    a.name.localeCompare(
                        b.name
                    )
            );

    }, [rooms]);


    // ========================================================
    // FLOORS
    // ========================================================

    const floors = useMemo(() => {

        const values =
            rooms
                .map(
                    (room) =>
                        room.floor
                )
                .filter(
                    (floor) =>
                        floor !== undefined &&
                        floor !== null
                );


        return [
            ...new Set(values)
        ].sort(
            (a, b) =>
                a - b
        );

    }, [rooms]);

    // ========================================================
    // FILTER ROOMS
    // ========================================================

    const filteredRooms =
        useMemo(() => {

            const searchValue =
                search
                    .toLowerCase()
                    .trim();


            return rooms.filter(
                (room) => {

                    const roomName =
                        String(
                            room.name || ""
                        ).toLowerCase();


                    const buildingName =
                        String(
                            room.building?.name || ""
                        ).toLowerCase();


                    const matchesSearch =
                        !searchValue ||
                        roomName.includes(searchValue) ||
                        buildingName.includes(searchValue);


                    const matchesBuilding =
                        buildingFilter === "ALL" ||
                        String(room.buildingId) ===
                        String(buildingFilter);


                    const matchesClassification =
                        classificationFilter === "ALL" ||
                        room.classification ===
                        classificationFilter;


                    const matchesFloor =
                        floorFilter === "ALL" ||
                        String(room.floor) ===
                        String(floorFilter);


                    return (
                        matchesSearch &&
                        matchesBuilding &&
                        matchesClassification &&
                        matchesFloor
                    );

                }
            );

        }, [
            rooms,
            search,
            buildingFilter,
            classificationFilter,
            floorFilter
        ]);


    // ========================================================
    // DISPLAYED ROOM CARDS
    // ========================================================

    const featuredRooms = filteredRooms;


    // ========================================================
    // RENDER
    // ========================================================

    return (

        <div className="program-head-room-page">

            {/* =================================================
                HEADER
            ================================================= */}

            <section className="program-head-room-header">

                <div>

                    <h1>
                        Room Management
                    </h1>

                    <p>
                        View and monitor physical lecture
                        spaces, specialized computer labs,
                        and scientific research facilities
                        across the main campus.
                    </p>

                </div>

            </section>


            {/* =================================================
                SEARCH / FILTERS
            ================================================= */}

            <section className="program-head-room-filters">

                <div className="program-head-room-search">

                    <Search size={17} />

                    <input
                        type="text"
                        placeholder="Search room name or building..."
                        value={search}
                        onChange={(event) =>
                            setSearch(
                                event.target.value
                            )
                        }
                    />

                </div>


                <div className="program-head-room-filter">

                    <label>
                        BUILDING
                    </label>

                    <select
                        value={buildingFilter}
                        onChange={(event) =>
                            setBuildingFilter(
                                event.target.value
                            )
                        }
                    >

                        <option value="ALL">
                            All Buildings
                        </option>

                        {buildings.map(
                            (building) => (

                                <option
                                    key={building.id}
                                    value={building.id}
                                >
                                    {building.name}
                                </option>

                            )
                        )}

                    </select>

                </div>


                <div className="program-head-room-filter">

                    <label>
                        ROOM CLASSIFICATION
                    </label>

                    <select
                        value={
                            classificationFilter
                        }
                        onChange={(event) =>
                            setClassificationFilter(
                                event.target.value
                            )
                        }
                    >

                        <option value="ALL">
                            All Types
                        </option>

                        {Object.entries(
                            classificationLabels
                        ).map(
                            ([value, label]) => (

                                <option
                                    key={value}
                                    value={value}
                                >
                                    {label}
                                </option>

                            )
                        )}

                    </select>

                </div>


                <div className="program-head-room-filter">

                    <label>
                        FLOOR
                    </label>

                    <select
                        value={floorFilter}
                        onChange={(event) =>
                            setFloorFilter(
                                event.target.value
                            )
                        }
                    >

                        <option value="ALL">
                            All Floors
                        </option>

                        {floors.map(
                            (floor) => (

                                <option
                                    key={floor}
                                    value={floor}
                                >
                                    {floor}
                                    {floor === 1
                                        ? "st"
                                        : floor === 2
                                            ? "nd"
                                            : floor === 3
                                                ? "rd"
                                                : "th"}{" "}
                                    Floor
                                </option>

                            )
                        )}

                    </select>

                </div>

                <div className="program-head-room-view-toggle">

                    <button
                        type="button"
                        className={viewMode === "grid" ? "active" : ""}
                        onClick={() => setViewMode("grid")}
                        title="Grid View"
                        aria-label="Grid View"
                    >
                        <LayoutGrid size={17} />
                    </button>

                    <button
                        type="button"
                        className={viewMode === "list" ? "active" : ""}
                        onClick={() => setViewMode("list")}
                        title="List View"
                        aria-label="List View"
                    >
                        <List size={17} />
                    </button>

                </div>
            </section>


            {/* =================================================
                ERROR
            ================================================= */}

            {error && (

                <div className="program-head-room-error">
                    {error}
                </div>

            )}


            {/* =================================================
                LOADING
            ================================================= */}

            {loading ? (

                <div className="program-head-room-loading">
                    Loading rooms...
                </div>

            ) : (

                <>

                    {/* =========================================
                        ROOM CARDS
                    ========================================= */}

                    {viewMode === "grid" && featuredRooms.length > 0 && (

                        <section className="program-head-room-card-grid">

                            {featuredRooms.map(
                                (room) => (

                                    <article
                                        className="program-head-room-card"
                                        key={room.id}
                                    >

                                        <div className="program-head-room-image">

                                            <img
                                                src={
                                                    classificationImages[
                                                    room.classification
                                                    ] || lectureRoomImage
                                                }
                                                alt={getClassificationLabel(
                                                    room.classification
                                                )}
                                            />

                                            <div
                                                className={
                                                    `program-head-room-status ${getStatusClass(
                                                        room.status
                                                    )}`
                                                }
                                            >
                                                <span></span>

                                                {getStatusLabel(room.status)}
                                            </div>

                                            <div className="program-head-room-location">
                                                {room.building?.name || "Campus"}
                                                {" • "}
                                                Floor {room.floor ?? "-"}
                                            </div>

                                        </div>

                                        <div className="program-head-room-card-content">

                                            <div>

                                                <h3>
                                                    {
                                                        room.name ||
                                                        "Unnamed Room"
                                                    }
                                                </h3>

                                                <p>
                                                    {
                                                        getClassificationLabel(
                                                            room.classification
                                                        )
                                                    }
                                                </p>

                                                <div className="program-head-room-facilities">

                                                    {getRoomFacilities(room).length > 0 ? (

                                                        getRoomFacilities(room).map((facility) => (
                                                            <span key={facility}>
                                                                {facility}
                                                            </span>
                                                        ))

                                                    ) : (

                                                        <span className="no-facilities">
                                                            No additional facilities
                                                        </span>

                                                    )}

                                                </div>

                                            </div>


                                            <div className="program-head-room-capacity">

                                                <strong>
                                                    {
                                                        room.capacity ??
                                                        "-"
                                                    }
                                                </strong>

                                                <span>
                                                    CAPACITY
                                                </span>

                                            </div>

                                        </div>

                                    </article>

                                )
                            )}

                        </section>

                    )}


                    {/* =========================================
                        EMPTY STATE
                    ========================================= */}

                    {filteredRooms.length === 0 && (

                        <div className="program-head-room-empty">

                            <DoorOpen size={34} />

                            <h3>
                                No rooms found
                            </h3>

                            <p>
                                Try changing your
                                search or filters.
                            </p>

                        </div>

                    )}


                    {/* =========================================
                        MASTER ROOM LEDGER
                    ========================================= */}

                    {viewMode === "list" && filteredRooms.length > 0 && (

                        <section className="program-head-room-ledger">

                            <div className="program-head-room-ledger-header">

                                <div>

                                    <h2>
                                        Master Room Ledger
                                    </h2>

                                    <p>
                                        View campus room
                                        availability and
                                        facility information.
                                    </p>

                                </div>


                                <div className="program-head-room-ledger-count">

                                    Showing{" "}
                                    {
                                        filteredRooms.length
                                    }{" "}
                                    of{" "}
                                    {
                                        rooms.length
                                    }{" "}
                                    rooms

                                </div>

                            </div>


                            <div className="program-head-room-table-wrapper">

                                <table className="program-head-room-table">

                                    <thead>

                                        <tr>

                                            <th>
                                                ROOM NAME
                                            </th>

                                            <th>
                                                CLASSIFICATION
                                            </th>

                                            <th>
                                                LOCATION
                                            </th>

                                            <th>
                                                CAPACITY
                                            </th>

                                            <th>
                                                STATUS
                                            </th>

                                        </tr>

                                    </thead>


                                    <tbody>

                                        {filteredRooms.map(
                                            (room) => (

                                                <tr
                                                    key={room.id}
                                                >

                                                    <td>
                                                        <strong>
                                                            {
                                                                room.name ||
                                                                "Unnamed Room"
                                                            }
                                                        </strong>
                                                    </td>

                                                    <td>

                                                        {
                                                            getClassificationLabel(
                                                                room.classification
                                                            )
                                                        }

                                                    </td>


                                                    <td>

                                                        <span className="program-head-room-location-cell">

                                                            <MapPin
                                                                size={14}
                                                            />

                                                            {
                                                                room.building?.name ||
                                                                "Unassigned"
                                                            }

                                                            ,
                                                            {" "}
                                                            Flr{" "}

                                                            {
                                                                room.floor ??
                                                                "-"
                                                            }

                                                        </span>

                                                    </td>


                                                    <td>

                                                        <span className="program-head-room-capacity-cell">

                                                            <Users
                                                                size={14}
                                                            />

                                                            {
                                                                room.capacity ??
                                                                "-"
                                                            }

                                                        </span>

                                                    </td>


                                                    <td>

                                                        <span
                                                            className={
                                                                `program-head-room-table-status ${getStatusClass(
                                                                    room.status
                                                                )}`
                                                            }
                                                        >

                                                            {
                                                                getStatusLabel(
                                                                    room.status
                                                                )
                                                            }

                                                        </span>

                                                    </td>

                                                </tr>

                                            )
                                        )}

                                    </tbody>

                                </table>

                            </div>

                        </section>

                    )}

                </>

            )}

        </div>

    );

}


export default RoomManagement;