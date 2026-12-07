import { useEffect, useRef } from "react";
import { trackPageView } from "../services/analyticsService";

const usePageTracking = (module, route) => {
    const tracked = useRef(false);

    useEffect(() => {
        if (tracked.current) {
            return;
        }

        tracked.current = true;

        trackPageView(module, route).catch((error) => {
            console.error(
                `Failed to track ${module} page view:`,
                error
            );
        });
    }, [module, route]);
};

export default usePageTracking;