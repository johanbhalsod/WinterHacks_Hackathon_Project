"""UTC timestamp helper producing ISO-8601 strings like 2026-12-17T12:00:00Z."""

from datetime import datetime, timezone


def utc_now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
