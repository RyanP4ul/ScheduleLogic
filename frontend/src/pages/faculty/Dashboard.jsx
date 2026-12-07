import { useEffect, useMemo, useState } from "react";

import {
    CalendarDays,
    Clock3,
    Users,
    BookOpen,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    MapPin,
    Megaphone,
    Pencil,
    UserCheck,
    X,
    Save
} from "lucide-react";

import api from "../../services/api";

import "../../styles/faculty/dashboard.css";


const DAYS = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY"
];


const DAY_LABELS = {
    MONDAY: "Monday",
    TUESDAY: "Tuesday",
    WEDNESDAY: "Wednesday",
    THURSDAY: "Thursday",
    FRIDAY: "Friday",
    SATURDAY: "Saturday"
};


const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December"
];


const formatTime = (time) => {

    if (!time) {
        return "";
    }


    const [hours, minutes] =
        time.split(":").map(Number);


    const date =
        new Date();

    date.setHours(
        hours,
        minutes,
        0,
        0
    );


    return date.toLocaleTimeString(
        "en-US",
        {
            hour: "numeric",
            minute: "2-digit"
        }
    );

};


const timeToMinutes = (time) => {

    if (!time) {
        return 0;
    }


    const [
        hours,
        minutes
    ] = time
        .split(":")
        .map(Number);


    return (
        hours * 60 +
        minutes
    );

};


const calculateHours = (start, end) => {

    const difference =
        timeToMinutes(end) -
        timeToMinutes(start);


    return difference > 0
        ? difference / 60
        : 0;

};


const getTodayName = () => {

    const day =
        new Date().getDay();


    const mapping = [

        "SUNDAY",

        "MONDAY",

        "TUESDAY",

        "WEDNESDAY",

        "THURSDAY",

        "FRIDAY",

        "SATURDAY"

    ];


    return mapping[day];

};


function Dashboard() {

    const [faculty, setFaculty] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");


    const [calendarDate, setCalendarDate] =
        useState(new Date());

    // ========================================================
    // AVAILABILITY MODAL
    // ========================================================

    const [showAvailabilityModal, setShowAvailabilityModal] =
        useState(false);

    const [availabilityForm, setAvailabilityForm] =
        useState({
            day: "MONDAY",
            startTime: "08:00",
            endTime: "17:00"
        });

    const [editingAvailability, setEditingAvailability] =
        useState(null);

    const [availabilityLoading, setAvailabilityLoading] =
        useState(false);

    const [availabilityMessage, setAvailabilityMessage] =
        useState({
            type: "",
            text: ""
        });


    // ========================================================
    // FETCH FACULTY DATA
    // ========================================================

    useEffect(() => {

        const loadFaculty =
            async () => {

                try {

                    setLoading(true);

                    setError("");


                    const data =
                        await api("/faculty");


                    const currentFaculty =
                        Array.isArray(data)
                            ? data[0]
                            : null;


                    if (!currentFaculty) {

                        throw new Error(
                            "Faculty information could not be found."
                        );

                    }


                    setFaculty(
                        currentFaculty
                    );

                } catch (error) {

                    console.error(
                        "Faculty dashboard error:",
                        error
                    );


                    setError(
                        error.message ||
                        "Failed to load faculty dashboard."
                    );

                } finally {

                    setLoading(false);

                }

            };


        loadFaculty();

    }, []);


    // ========================================================
    // DERIVED DATA
    // ========================================================

    const schedules =
        faculty?.schedules || [];


    const availabilities =
        faculty?.availabilities || [];


    const uniqueSubjects =
        useMemo(() => {

            return new Set(
                schedules.map(
                    schedule =>
                        schedule.courseId
                )
            ).size;

        }, [schedules]);


    const uniqueSections =
        useMemo(() => {

            return new Set(
                schedules.map(
                    schedule =>
                        schedule.sectionId
                )
            ).size;

        }, [schedules]);


    const totalTeachingHours =
        useMemo(() => {

            return schedules.reduce(
                (
                    total,
                    schedule
                ) => {

                    return (
                        total +
                        calculateHours(
                            schedule.startTime,
                            schedule.endTime
                        )
                    );

                },
                0
            );

        }, [schedules]);


    const today =
        getTodayName();


    const todaySchedules =
        useMemo(() => {

            return schedules
                .filter(
                    schedule =>
                        schedule.day === today
                )
                .sort(
                    (a, b) =>
                        timeToMinutes(
                            a.startTime
                        ) -
                        timeToMinutes(
                            b.startTime
                        )
                );

        }, [schedules, today]);


    const weeklyHours =
        totalTeachingHours;


    const todayHours =
        useMemo(() => {

            return todaySchedules.reduce(
                (
                    total,
                    schedule
                ) => {

                    return (
                        total +
                        calculateHours(
                            schedule.startTime,
                            schedule.endTime
                        )
                    );

                },
                0
            );

        }, [todaySchedules]);


    const availabilityCount =
        availabilities.length;


    // ========================================================
    // CURRENT CLASS
    // ========================================================

    const currentClass =
        useMemo(() => {

            const now =
                new Date();


            const currentMinutes =
                now.getHours() * 60 +
                now.getMinutes();


            return todaySchedules.find(
                schedule => {

                    const start =
                        timeToMinutes(
                            schedule.startTime
                        );

                    const end =
                        timeToMinutes(
                            schedule.endTime
                        );


                    return (
                        currentMinutes >= start &&
                        currentMinutes < end
                    );

                }
            );

        }, [todaySchedules]);


    // ========================================================
    // CALENDAR
    // ========================================================

    const calendarDays =
        useMemo(() => {

            const year =
                calendarDate.getFullYear();

            const month =
                calendarDate.getMonth();


            const firstDay =
                new Date(
                    year,
                    month,
                    1
                ).getDay();


            const totalDays =
                new Date(
                    year,
                    month + 1,
                    0
                ).getDate();


            const days = [];


            for (
                let i = 0;
                i < firstDay;
                i++
            ) {

                days.push(null);

            }


            for (
                let day = 1;
                day <= totalDays;
                day++
            ) {

                days.push(day);

            }


            return days;

        }, [calendarDate]);


    const goPreviousMonth = () => {

        setCalendarDate(
            previous => {

                return new Date(
                    previous.getFullYear(),
                    previous.getMonth() - 1,
                    1
                );

            }
        );

    };


    const goNextMonth = () => {

        setCalendarDate(
            previous => {

                return new Date(
                    previous.getFullYear(),
                    previous.getMonth() + 1,
                    1
                );

            }
        );

    };

    // ========================================================
    // AVAILABILITY MANAGEMENT
    // ========================================================

    const openAvailabilityModal = () => {

        setEditingAvailability(null);

        setAvailabilityForm({
            day: "MONDAY",
            startTime: "08:00",
            endTime: "17:00"
        });

        setAvailabilityMessage({
            type: "",
            text: ""
        });

        setShowAvailabilityModal(true);

    };


    const editAvailability = (availability) => {

        setEditingAvailability(availability);

        setAvailabilityForm({
            day: availability.day,
            startTime: availability.startTime,
            endTime: availability.endTime
        });

        setAvailabilityMessage({
            type: "",
            text: ""
        });

        setShowAvailabilityModal(true);

    };


    const handleAvailabilityChange = (event) => {

        const {
            name,
            value
        } = event.target;

        setAvailabilityForm(previous => ({
            ...previous,
            [name]: value
        }));

    };


    const handleAvailabilitySubmit = async (event) => {

        event.preventDefault();

        // Wednesday institution-wide event restriction
        if (
            availabilityForm.day === "WEDNESDAY" &&
            timeToMinutes(availabilityForm.startTime) < 15 * 60 &&
            timeToMinutes(availabilityForm.endTime) > 13 * 60
        ) {
            setAvailabilityMessage({
                type: "error",
                text: "Wednesday availability cannot overlap with the institution-wide event from 1:00 PM to 3:00 PM."
            });

            return;
        }

        try {

            setAvailabilityLoading(true);

            setAvailabilityMessage({
                type: "",
                text: ""
            });

            const endpoint = editingAvailability
                ? `/faculty-availability/${editingAvailability.id}`
                : "/faculty-availability";

            const method = editingAvailability
                ? "PATCH"
                : "POST";

            await api(
                endpoint,
                {
                    method,
                    body: JSON.stringify(availabilityForm)
                }
            );

            // Refresh faculty information
            const updatedFaculty = await api("/faculty");

            const currentFaculty = Array.isArray(updatedFaculty)
                ? updatedFaculty[0]
                : null;

            if (currentFaculty) {
                setFaculty(currentFaculty);
            }

            setAvailabilityMessage({
                type: "success",
                text: "Your availability has been saved successfully."
            });

        } catch (error) {

            setAvailabilityMessage({
                type: "error",
                text: error.message ||
                    "Failed to save availability."
            });

        } finally {

            setAvailabilityLoading(false);

        }

    };

    const handleAvailabilityDelete = async () => {

        if (!editingAvailability) return;

        try {

            setAvailabilityLoading(true);

            setAvailabilityMessage({
                type: "",
                text: ""
            });

            await api(
                `/faculty-availability/${editingAvailability.id}`,
                {
                    method: "DELETE"
                }
            );

            const updatedFaculty = await api("/faculty");

            const currentFaculty = Array.isArray(updatedFaculty)
                ? updatedFaculty[0]
                : null;

            if (currentFaculty) {
                setFaculty(currentFaculty);
            }

            setShowAvailabilityModal(false);

        } catch (error) {

            setAvailabilityMessage({
                type: "error",
                text: error.message ||
                    "Failed to delete availability."
            });

        } finally {

            setAvailabilityLoading(false);

        }

    };


    // ========================================================
    // WEEKLY SCHEDULE GROUPING
    // ========================================================

    const schedulesByDay =
        useMemo(() => {

            const grouped = {};


            DAYS.forEach(
                day => {
                    grouped[day] =
                        schedules
                            .filter(
                                schedule =>
                                    schedule.day === day
                            )
                            .sort(
                                (a, b) =>
                                    timeToMinutes(
                                        a.startTime
                                    ) -
                                    timeToMinutes(
                                        b.startTime
                                    )
                            );
                }
            );


            return grouped;

        }, [schedules]);


    // ========================================================
    // LOADING
    // ========================================================

    if (loading) {

        return (

            <div className="faculty-dashboard-loading">

                <div className="faculty-dashboard-spinner"></div>

                <p>
                    Loading your dashboard...
                </p>

            </div>

        );

    }


    // ========================================================
    // ERROR
    // ========================================================

    if (error) {

        return (

            <div className="faculty-dashboard-error">

                <h2>
                    Unable to load dashboard
                </h2>

                <p>
                    {error}
                </p>

            </div>

        );

    }


    // ========================================================
    // DASHBOARD
    // ========================================================

    return (

        <div className="faculty-dashboard">


            {/* =================================================
                HEADER
            ================================================= */}

            <div className="faculty-dashboard-header">

                <div>

                    <h1>
                        Faculty Dashboard
                    </h1>

                    <p>
                        Overview of your teaching schedule
                        and academic workload.
                    </p>

                </div>


                <div className="faculty-dashboard-date">

                    <CalendarDays
                        size={18}
                    />

                    <span>

                        {new Date().toLocaleDateString(
                            "en-US",
                            {
                                weekday: "long",
                                month: "long",
                                day: "numeric",
                                year: "numeric"
                            }
                        )}

                    </span>

                </div>

            </div>


            {/* =================================================
                WELCOME CARD
            ================================================= */}

            <section className="faculty-welcome-card">


                <div className="faculty-welcome-content">

                    <span className="faculty-welcome-label">

                        FACULTY PORTAL

                    </span>


                    <h2>

                        Welcome back,{" "}

                        {faculty?.name || "Faculty Member"}!

                    </h2>


                    <p>

                        Here's your teaching schedule,
                        workload, and availability overview.

                    </p>


                    <div className="faculty-welcome-details">


                        <div>

                            <span>
                                Faculty ID
                            </span>

                            <strong>
                                FAC-{String(
                                    faculty?.id || 0
                                ).padStart(4, "0")}
                            </strong>

                        </div>


                        <div>

                            <span>
                                Department
                            </span>

                            <strong>

                                {faculty?.program?.code ||
                                    "Unassigned"}

                            </strong>

                        </div>


                        <div>

                            <span>
                                Classification
                            </span>

                            <strong>

                                {faculty?.classification ===
                                    "FULL_TIME"
                                    ? "Full-Time"
                                    : "Part-Time"}

                            </strong>

                        </div>


                    </div>

                </div>


                <div className="faculty-welcome-icon">

                    <UserCheck
                        size={82}
                        strokeWidth={1.2}
                    />

                </div>

            </section>


            {/* =================================================
                STATISTICS
            ================================================= */}

            <section className="faculty-stat-grid">


                <div className="faculty-stat-card">

                    <div className="faculty-stat-icon blue">

                        <BookOpen
                            size={21}
                        />

                    </div>


                    <div>

                        <span>
                            Subjects
                        </span>

                        <strong>
                            {uniqueSubjects}
                        </strong>

                        <small>
                            Assigned this semester
                        </small>

                    </div>

                </div>


                <div className="faculty-stat-card">

                    <div className="faculty-stat-icon yellow">

                        <Users
                            size={21}
                        />

                    </div>


                    <div>

                        <span>
                            Total Sections
                        </span>

                        <strong>
                            {uniqueSections}
                        </strong>

                        <small>
                            Active teaching sections
                        </small>

                    </div>

                </div>


                <div className="faculty-stat-card">

                    <div className="faculty-stat-icon green">

                        <Clock3
                            size={21}
                        />

                    </div>


                    <div>

                        <span>
                            Teaching Hours
                        </span>

                        <strong>
                            {totalTeachingHours.toFixed(1)}h
                        </strong>

                        <small>
                            Weekly teaching load
                        </small>

                    </div>

                </div>


                <div className="faculty-stat-card">

                    <div className="faculty-stat-icon purple">

                        <CheckCircle2
                            size={21}
                        />

                    </div>


                    <div>

                        <span>
                            Availability
                        </span>

                        <strong>
                            {availabilityCount}
                        </strong>

                        <small>
                            Availability periods
                        </small>

                    </div>

                </div>


            </section>


            {/* =================================================
                MAIN GRID
            ================================================= */}

            <div className="faculty-dashboard-grid">


                {/* =================================================
                    LEFT COLUMN
                ================================================= */}

                <div className="faculty-dashboard-left">


                    {/* TODAY */}

                    <section className="faculty-panel">


                        <div className="faculty-panel-header">

                            <div>

                                <h3>
                                    My Schedule Today
                                </h3>

                                <p>
                                    {DAY_LABELS[today] ||
                                        "Today"}
                                </p>

                            </div>


                            <span className="faculty-class-count">

                                {todaySchedules.length}{" "}

                                {todaySchedules.length === 1
                                    ? "class"
                                    : "classes"}

                            </span>

                        </div>


                        <div className="faculty-today-list">


                            {todaySchedules.length === 0 ? (

                                <div className="faculty-empty-state">

                                    <CalendarDays
                                        size={32}
                                    />

                                    <strong>
                                        No classes today
                                    </strong>

                                    <span>
                                        You have no scheduled
                                        classes for today.
                                    </span>

                                </div>

                            ) : (

                                todaySchedules.map(
                                    schedule => {

                                        const isCurrent =
                                            currentClass?.id ===
                                            schedule.id;


                                        return (

                                            <div
                                                className={`faculty-class-card ${isCurrent
                                                    ? "current"
                                                    : ""
                                                    }`}
                                                key={schedule.id}
                                            >

                                                <div className="faculty-class-time">

                                                    <strong>

                                                        {formatTime(
                                                            schedule.startTime
                                                        )}

                                                    </strong>

                                                    <span>

                                                        {formatTime(
                                                            schedule.endTime
                                                        )}

                                                    </span>

                                                </div>


                                                <div className="faculty-class-line"></div>


                                                <div className="faculty-class-information">

                                                    <div className="faculty-class-title-row">

                                                        <h4>

                                                            {schedule.course?.code ||
                                                                "Course"}

                                                        </h4>


                                                        {isCurrent && (

                                                            <span className="faculty-current-badge">

                                                                Ongoing

                                                            </span>

                                                        )}

                                                    </div>


                                                    <p>

                                                        {schedule.course?.name ||
                                                            "Course name"}

                                                    </p>


                                                    <div className="faculty-class-meta">

                                                        <span>

                                                            <Users
                                                                size={14}
                                                            />

                                                            {schedule.section?.name ||
                                                                "Section"}

                                                        </span>


                                                        <span>

                                                            <MapPin
                                                                size={14}
                                                            />

                                                            {schedule.room?.code ||
                                                                schedule.room?.name ||
                                                                "Room"}

                                                        </span>

                                                    </div>

                                                </div>

                                            </div>

                                        );

                                    }
                                )

                            )}

                        </div>

                    </section>


                    {/* WEEKLY OVERVIEW */}

                    <section className="faculty-panel">


                        <div className="faculty-panel-header">

                            <div>

                                <h3>
                                    Weekly Overview
                                </h3>

                                <p>
                                    Your teaching schedule
                                </p>

                            </div>

                        </div>


                        <div className="faculty-weekly-grid">


                            {DAYS.map(
                                day => (

                                    <div
                                        className={`faculty-week-day ${day === today
                                            ? "today"
                                            : ""
                                            }`}
                                        key={day}
                                    >

                                        <div className="faculty-week-day-header">

                                            <strong>
                                                {DAY_LABELS[day].slice(
                                                    0,
                                                    3
                                                )}
                                            </strong>

                                            <span>
                                                {
                                                    schedulesByDay[
                                                        day
                                                    ].length
                                                }
                                            </span>

                                        </div>


                                        <div className="faculty-week-day-classes">

                                            {schedulesByDay[day].length === 0 ? (

                                                <span className="faculty-no-class">
                                                    —
                                                </span>

                                            ) : (

                                                schedulesByDay[day].map(
                                                    schedule => (

                                                        <div
                                                            className="faculty-week-class"
                                                            key={schedule.id}
                                                        >

                                                            <strong>

                                                                {formatTime(
                                                                    schedule.startTime
                                                                )}

                                                            </strong>

                                                            <span>

                                                                {schedule.course?.code ||
                                                                    "Course"}

                                                            </span>

                                                            <small>

                                                                {schedule.room?.code ||
                                                                    schedule.room?.name ||
                                                                    "Room"}

                                                            </small>

                                                        </div>

                                                    )
                                                )

                                            )}

                                        </div>

                                    </div>

                                )
                            )}

                        </div>

                    </section>


                </div>


                {/* =================================================
                    RIGHT COLUMN
                ================================================= */}

                <div className="faculty-dashboard-right">


                    {/* CALENDAR */}

                    <section className="faculty-panel faculty-calendar-panel">


                        <div className="faculty-calendar-header">

                            <h3>

                                {MONTHS[
                                    calendarDate.getMonth()
                                ]}{" "}

                                {calendarDate.getFullYear()}

                            </h3>


                            <div>

                                <button
                                    type="button"
                                    onClick={
                                        goPreviousMonth
                                    }
                                >

                                    <ChevronLeft
                                        size={17}
                                    />

                                </button>


                                <button
                                    type="button"
                                    onClick={
                                        goNextMonth
                                    }
                                >

                                    <ChevronRight
                                        size={17}
                                    />

                                </button>

                            </div>

                        </div>


                        <div className="faculty-calendar-weekdays">

                            {[
                                "S",
                                "M",
                                "T",
                                "W",
                                "T",
                                "F",
                                "S"
                            ].map(
                                (day, index) => (

                                    <span
                                        key={`${day}-${index}`}
                                    >
                                        {day}
                                    </span>

                                )
                            )}

                        </div>


                        <div className="faculty-calendar-days">

                            {calendarDays.map(
                                (day, index) => {

                                    if (!day) {

                                        return (
                                            <span
                                                key={`empty-${index}`}
                                            />
                                        );

                                    }


                                    const currentDate =
                                        new Date();


                                    const isToday =
                                        day ===
                                        currentDate.getDate() &&
                                        calendarDate.getMonth() ===
                                        currentDate.getMonth() &&
                                        calendarDate.getFullYear() ===
                                        currentDate.getFullYear();


                                    return (

                                        <button
                                            type="button"
                                            className={
                                                isToday
                                                    ? "today"
                                                    : ""
                                            }
                                            key={day}
                                        >

                                            {day}

                                        </button>

                                    );

                                }
                            )}

                        </div>

                    </section>

                    {/* AVAILABILITY */}

                    <section className="faculty-panel">


                        <div className="faculty-panel-header">

                            <div>

                                <h3>
                                    Availability Summary
                                </h3>

                                <p>
                                    Your current availability
                                </p>

                            </div>


                            <UserCheck
                                size={19}
                            />

                        </div>


                        {availabilities.length === 0 ? (

                            <div className="faculty-availability-empty">

                                <span>
                                    No availability periods
                                    have been configured.
                                </span>

                            </div>

                        ) : (

                            <div className="faculty-availability-list">

                                {availabilities
                                    .map(
                                        availability => (

                                            <div
                                                key={availability.id}
                                                className="faculty-availability-row"
                                            >
                                                <strong>
                                                    {DAY_LABELS[availability.day]?.slice(0, 3)}
                                                </strong>

                                                <span>
                                                    {formatTime(availability.startTime)}
                                                    {" – "}
                                                    {formatTime(availability.endTime)}
                                                </span>

                                                <button
                                                    type="button"
                                                    className="faculty-availability-edit"
                                                    onClick={() => editAvailability(availability)}
                                                    title="Edit availability"
                                                >
                                                    <Pencil size={13} />
                                                </button>
                                            </div>

                                        )
                                    )}

                            </div>

                        )}


                        <button
                            type="button"
                            className="faculty-edit-availability"
                            onClick={openAvailabilityModal}
                        >

                            <Pencil
                                size={15}
                            />

                            Edit Availability Preferences

                        </button>

                    </section>


                    {/* ANNOUNCEMENT */}

                    <section className="faculty-announcement">

                        <div className="faculty-announcement-icon">

                            <Megaphone
                                size={19}
                            />

                        </div>


                        <div>

                            <strong>
                                Academic Scheduling
                            </strong>

                            <p>
                                Keep your availability updated
                                to help maintain accurate
                                scheduling.
                            </p>

                        </div>

                    </section>


                </div>

            </div>

            {/* =================================================
    AVAILABILITY MODAL
================================================= */}

            {showAvailabilityModal && (

                <div
                    className="faculty-modal-overlay"
                    onClick={(event) => {
                        if (
                            !availabilityLoading &&
                            event.target === event.currentTarget
                        ) {
                            setShowAvailabilityModal(false);
                        }
                    }}
                >

                    <div
                        className="faculty-availability-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="faculty-availability-title"
                    >

                        <div className="faculty-modal-header">

                            <div>
                                <h2 id="faculty-availability-title">
                                    {editingAvailability
                                        ? "Edit Availability"
                                        : "Set Availability"}
                                </h2>

                                <p>
                                    Manage your available teaching days and hours.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowAvailabilityModal(false)}
                                disabled={availabilityLoading}
                            >
                                <X size={20} />
                            </button>

                        </div>


                        <form onSubmit={handleAvailabilitySubmit}>

                            <div className="faculty-modal-body">

                                <div className="faculty-availability-notice">

                                    <CheckCircle2 size={17} />

                                    <span>
                                        Valid availability submissions are
                                        automatically approved.
                                    </span>

                                </div>


                                <div className="faculty-form-group">

                                    <label htmlFor="availability-day">
                                        Day
                                    </label>

                                    <select
                                        id="availability-day"
                                        name="day"
                                        value={availabilityForm.day}
                                        onChange={handleAvailabilityChange}
                                        disabled={availabilityLoading}
                                        required
                                    >

                                        {DAYS.map(day => (
                                            <option
                                                key={day}
                                                value={day}
                                            >
                                                {DAY_LABELS[day]}
                                            </option>
                                        ))}

                                    </select>

                                </div>


                                <div className="faculty-availability-time-fields">

                                    <div className="faculty-form-group">

                                        <label htmlFor="availability-start">
                                            Available From
                                        </label>

                                        <input
                                            id="availability-start"
                                            type="time"
                                            name="startTime"
                                            value={availabilityForm.startTime}
                                            onChange={handleAvailabilityChange}
                                            disabled={availabilityLoading}
                                            required
                                        />

                                    </div>


                                    <div className="faculty-form-group">

                                        <label htmlFor="availability-end">
                                            Available Until
                                        </label>

                                        <input
                                            id="availability-end"
                                            type="time"
                                            name="endTime"
                                            value={availabilityForm.endTime}
                                            onChange={handleAvailabilityChange}
                                            disabled={availabilityLoading}
                                            required
                                        />

                                    </div>

                                </div>


                                {availabilityMessage.text && (

                                    <div
                                        className={`faculty-availability-message ${availabilityMessage.type}`}
                                        role="alert"
                                    >
                                        {availabilityMessage.text}
                                    </div>

                                )}

                            </div>


                            <div className="faculty-modal-footer">

                                {editingAvailability && (

                                    <button
                                        type="button"
                                        className="faculty-availability-delete"
                                        onClick={handleAvailabilityDelete}
                                        disabled={availabilityLoading}
                                    >
                                        Delete
                                    </button>

                                )}

                                <button
                                    type="button"
                                    className="faculty-modal-cancel"
                                    onClick={() => setShowAvailabilityModal(false)}
                                    disabled={availabilityLoading}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="faculty-modal-save"
                                    disabled={availabilityLoading}
                                >
                                    <Save size={15} />

                                    {availabilityLoading
                                        ? "Saving..."
                                        : editingAvailability
                                            ? "Update Availability"
                                            : "Submit Availability"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>



    );

}


export default Dashboard;