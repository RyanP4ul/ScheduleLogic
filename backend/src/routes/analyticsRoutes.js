const express = require("express");

const authenticate = require("../middleware/authenticate");

const {
  createPageView,
  getInterfaceUtilizationData,
  createExport,
  getExportVolumeData
} = require("../controllers/analyticsController");

const router = express.Router();

router.use(authenticate);

router.post(
    "/events/page-view",
    createPageView
);

router.post(
    "/events/export",
    createExport
);

router.get(
    "/interface-utilization",
    getInterfaceUtilizationData
);

router.get(
  "/export-volume",
  getExportVolumeData
);

module.exports = router;