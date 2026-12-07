import api from "./api";

export const trackPageView = async (
    module,
    route
) => {
    return api(
        "/analytics/events/page-view",
        {
            method: "POST",
            body: JSON.stringify({
                module,
                route
            })
        }
    );
};

export const getInterfaceUtilization = async () => {
    return api(
        "/analytics/interface-utilization"
    );
};

export const trackExport = async (
    format,
    reportType
) => {
    return api(
        "/analytics/events/export",
        {
            method: "POST",
            body: JSON.stringify({
                format,
                reportType
            })
        }
    );
};

export const getExportVolume = async () => {
  return api("/analytics/export-volume");
};