import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import api from "../../../services/api";

function FacultyProfileModal({
    faculty,
    onClose
}) {

    const [activeTab, setActiveTab] = useState("PROFILE");
    const [schedules, setSchedules] = useState([]);
    const [scheduleLoading, setScheduleLoading] = useState(false);
    const [scheduleError, setScheduleError] = useState("");

    useEffect(() => {
        if (!faculty?.id || activeTab !== "SCHEDULE") {
            return;
        }

        const loadSchedules = async () => {
            try {
                setScheduleLoading(true);
                setScheduleError("");

                const response = await api(
                    `/schedules?facultyId=${faculty.id}`
                );

                const data = Array.isArray(response)
                    ? response
                    : response.schedules ||
                    response.data?.schedules ||
                    response.data ||
                    [];

                setSchedules(data);
            } catch (error) {
                console.error("Failed to load faculty schedules:", error);
                setScheduleError("Failed to load faculty schedules.");
                setSchedules([]);
            } finally {
                setScheduleLoading(false);
            }
        };

        loadSchedules();
    }, [faculty?.id, activeTab]);

    if (!faculty) {
        return null;
    }

    const classification =
        faculty.classification === "PART_TIME"
            ? "Part-Time"
            : "Full-Time";

    const role =
        faculty.role === "PROGRAM_HEAD"
            ? "Program Head"
            : "Faculty";

    const program =
        faculty.program?.name || "Unassigned";


    const modal = (
        <div className="modal-overlay">

            <div className="faculty-profile-modal">

                <div className="profile-header">

                    <div className="profile-avatar">
                        {faculty.name
                            ?.charAt(0)
                            .toUpperCase()}
                    </div>

                    <div className="profile-heading">

                        <h2>
                            {faculty.name}
                        </h2>

                        <span>
                            F-{String(faculty.id).padStart(3, "0")}
                            {" | "}
                            {program}
                        </span>

                        <div className="profile-badges">

                            <span className="profile-status">
                                Active
                            </span>

                            <span className="profile-classification">
                                {classification}
                            </span>

                        </div>

                    </div>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                    >
                        <X size={24} />
                    </button>

                </div>

                <div className="profile-tabs">

                    <button
                        className={activeTab === "PROFILE" ? "active" : ""}
                        onClick={() => setActiveTab("PROFILE")}
                    >
                        Profile
                    </button>

                    <button
                        className={activeTab === "SCHEDULE" ? "active" : ""}
                        onClick={() => setActiveTab("SCHEDULE")}
                    >
                        Schedule
                    </button>

                </div>

                <div className="profile-content">

                    {activeTab === "PROFILE" && (
                        <>
                            <h3>Personal Information</h3>

                            <div className="profile-information">

                                <div>
                                    <span>Full Name</span>
                                    <strong>{faculty.name}</strong>
                                </div>

                                <div>
                                    <span>Email</span>
                                    <strong>{faculty.email}</strong>
                                </div>

                                <div>
                                    <span>Program</span>
                                    <strong>{program}</strong>
                                </div>

                                <div>
                                    <span>Classification</span>
                                    <strong>{classification}</strong>
                                </div>

                                <div>
                                    <span>Role</span>
                                    <strong>{role}</strong>
                                </div>

                                <div>
                                    <span>Status</span>
                                    <strong>ACTIVE</strong>
                                </div>

                            </div>
                        </>
                    )}

                    {activeTab === "SCHEDULE" && (
                        <>
                            <h3>Faculty Schedule</h3>

                            {scheduleLoading ? (
                                <p className="profile-empty">
                                    Loading schedules...
                                </p>
                            ) : scheduleError ? (
                                <p className="profile-empty">
                                    {scheduleError}
                                </p>
                            ) : schedules.length === 0 ? (
                                <p className="profile-empty">
                                    No schedules assigned to this faculty member.
                                </p>
                            ) : (
                                <div className="profile-schedule-list">

                                    {schedules.map((schedule) => {
                                        const sectionNames = [
                                            schedule.section?.name,
                                            ...(schedule.mergedSections || []).map(
                                                (item) => item.section?.name
                                            )
                                        ].filter(Boolean);

                                        return (
                                            <div
                                                className="profile-schedule-item"
                                                key={schedule.id}
                                            >
                                                <div className="profile-schedule-heading">
                                                    <strong>
                                                        {schedule.course?.code}
                                                        {" - "}
                                                        {schedule.course?.name}
                                                    </strong>

                                                    <span>
                                                        {schedule.component === "LABORATORY"
                                                            ? "Laboratory"
                                                            : "Lecture"}
                                                    </span>
                                                </div>

                                                <div className="profile-schedule-details">
                                                    <div>
                                                        <span>Section</span>
                                                        <strong>
                                                            {[...new Set(sectionNames)].join(", ") || "-"}
                                                        </strong>
                                                    </div>

                                                    <div>
                                                        <span>Day</span>
                                                        <strong>{schedule.day}</strong>
                                                    </div>

                                                    <div>
                                                        <span>Time</span>
                                                        <strong>
                                                            {schedule.startTime} - {schedule.endTime}
                                                        </strong>
                                                    </div>

                                                    <div>
                                                        <span>Room</span>
                                                        <strong>
                                                            {schedule.room?.name || "-"}
                                                        </strong>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}

                                </div>
                            )}
                        </>
                    )}

                </div>

                <div className="profile-footer">

                    <button
                        type="button"
                        className="modal-cancel"
                        onClick={onClose}
                    >
                        CLOSE
                    </button>

                </div>

            </div>

        </div>
    );

    return createPortal(
        modal,
        document.body
    );
}

export default FacultyProfileModal;