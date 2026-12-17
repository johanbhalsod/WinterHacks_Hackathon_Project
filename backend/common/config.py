"""Runtime configuration loaded from Lambda environment variables."""

import os

DONATIONS_TABLE = os.environ.get("DONATIONS_TABLE", "Donations")
REQUESTS_TABLE = os.environ.get("REQUESTS_TABLE", "Requests")
DELIVERIES_TABLE = os.environ.get("DELIVERIES_TABLE", "Deliveries")
