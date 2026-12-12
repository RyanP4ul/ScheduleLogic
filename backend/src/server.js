const express = require("express");
const cors = require("cors");
const sanitizeInput = require("./middleware/sanitizeInput");

const curriculumRoutes = require("./routes/curriculumRoutes");
const courseRoutes = require("./routes/courseRoutes");
const scheduleRoutes = require("./routes/scheduleRoutes");
const sectionRoutes = require("./routes/sectionRoutes")
const buildingRoutes = require("./routes/buildingRoutes");
const roomRoutes = require("./routes/roomRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const programRoutes = require("./routes/programRoutes");
const facultyRoutes = require("./routes/facultyRoutes");
const facultyAvailabilityRoutes = require("./routes/facultyAvailabilityRoutes");
const archiveRoutes = require("./routes/archiveRoutes");
const auditLogRoutes = require("./routes/auditLogRoutes");
const academicPeriodRoutes = require("./routes/academicPeriodRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const aiRoutes = require("./routes/aiRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

app.disable("x-powered-by");

app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
});

app.use(cors());
app.use(express.json({ limit: "5mb" }));
app.use(sanitizeInput);

app.get("/", (req, res) => {
    res.json({
        message: "ScheduLogic API is running!"
    });
});

app.use("/api/curriculums", curriculumRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/schedules", scheduleRoutes);
app.use("/api/sections", sectionRoutes);
app.use("/api/buildings", buildingRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/programs", programRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/faculty-availability", facultyAvailabilityRoutes);
app.use("/api/archives", archiveRoutes);
app.use("/api/audit-logs", auditLogRoutes);
app.use("/api/academic-periods", academicPeriodRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/notifications", notificationRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`ScheduLogic API running on port ${PORT}`);
});