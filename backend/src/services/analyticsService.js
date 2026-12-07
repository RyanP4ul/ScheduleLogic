const prisma = require("../config/prisma");

const trackPageView = async ({
    userId = null,
    module,
    route
}) => {
    return prisma.analyticsEvent.create({
        data: {
            userId,
            eventType: "PAGE_VIEW",
            module,
            route
        }
    });
};

const trackExport = async ({
    userId = null,
    format,
    reportType
}) => {
    return prisma.analyticsEvent.create({
        data: {
            userId,
            eventType: "EXPORT",
            exportFormat: format,
            reportType
        }
    });
};

const getExportVolume = async () => {
  const exports =
    await prisma.analyticsEvent.findMany({
      where: {
        eventType: "EXPORT"
      },
      select: {
        exportFormat: true
      }
    });

  const totalExports = exports.length;

  const counts = {
    PDF: 0,
    XLSX: 0,
    CSV: 0
  };

  exports.forEach((event) => {
    if (event.exportFormat) {
      counts[event.exportFormat]++;
    }
  });

  return {
    total: totalExports,
    data: [
      {
        format: "PDF",
        count: counts.PDF,
        percentage:
          totalExports > 0
            ? Math.round(
                (counts.PDF / totalExports) * 100
              )
            : 0
      },
      {
        format: "XLSX",
        count: counts.XLSX,
        percentage:
          totalExports > 0
            ? Math.round(
                (counts.XLSX / totalExports) * 100
              )
            : 0
      },
      {
        format: "CSV",
        count: counts.CSV,
        percentage:
          totalExports > 0
            ? Math.round(
                (counts.CSV / totalExports) * 100
              )
            : 0
      }
    ]
  };
};


const getInterfaceUtilization = async () => {
    const pageViews =
        await prisma.analyticsEvent.findMany({
            where: {
                eventType: "PAGE_VIEW"
            },
            select: {
                module: true
            }
        });

    const totalViews =
        pageViews.length;

    if (totalViews === 0) {
        return [];
    }

    const moduleCounts =
        new Map();

    pageViews.forEach((event) => {
        if (!event.module) {
            return;
        }

        const currentCount =
            moduleCounts.get(event.module) || 0;

        moduleCounts.set(
            event.module,
            currentCount + 1
        );
    });

    return Array.from(
        moduleCounts.entries()
    )
        .map(
            ([module, views]) => ({
                name: module,
                views,
                percentage:
                    Math.round(
                        (views / totalViews) * 100
                    )
            })
        )
        .sort(
            (a, b) =>
                b.views - a.views
        );
};


module.exports = {
  trackPageView,
  getInterfaceUtilization,
  trackExport,
  getExportVolume
};