
import { Link } from "react-router-dom";
import {
    Wrench,
    Clock3,
    ShieldCheck
} from "lucide-react";

import "../../styles/maintenance.css";

function MaintenancePage() {
    return (
        <div className="maintenance-page">
            <div className="maintenance-card">

                <div className="maintenance-icon">
                    <Wrench size={36} />
                </div>

                <span className="maintenance-label">
                    SYSTEM MAINTENANCE
                </span>

                <h1>
                    We'll be back soon!
                </h1>

                <p className="maintenance-description">
                    ScheduLogic is temporarily unavailable
                    while we perform system maintenance.
                    We're working to restore access as soon
                    as possible.
                </p>

                <div className="maintenance-info">

                    <div className="maintenance-info-icon">
                        <Clock3 size={20} />
                    </div>

                    <div>
                        <strong>Thank you for your patience</strong>
                        <p>
                            Please check back again later.
                        </p>
                    </div>

                </div>

                <div className="maintenance-footer">
                    <p>
                        <ShieldCheck size={16} />
                        STI College Balagtas
                    </p>

                    <Link to="/login">
                        Administrator access
                    </Link>
                </div>

            </div>
        </div>
    );
}

export default MaintenancePage;
