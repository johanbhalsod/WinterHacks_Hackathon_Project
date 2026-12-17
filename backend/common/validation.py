"""Request validation helpers matching shared/api-contract.md."""

from common.http import HttpError

ITEM_TYPES = ("blankets", "jackets", "sweaters", "socks", "other")
URGENCIES = ("critical", "high", "normal")
DELIVERY_STATUSES = ("Pending", "Claimed", "Delivered")


def require_string(data, field):
    value = data.get(field)
    if not isinstance(value, str) or not value.strip():
        raise HttpError(
            400,
            "VALIDATION_ERROR",
            f"'{field}' is required and must be a non-empty string.",
        )
    return value.strip()


def optional_string(data, field, default=""):
    value = data.get(field)
    if value is None:
        return default
    if not isinstance(value, str):
        raise HttpError(400, "VALIDATION_ERROR", f"'{field}' must be a string.")
    return value


def require_positive_int(data, field):
    value = data.get(field)
    if isinstance(value, bool) or not isinstance(value, int) or value <= 0:
        raise HttpError(
            400,
            "VALIDATION_ERROR",
            f"'{field}' is required and must be a positive integer.",
        )
    return value


def require_enum(data, field, allowed):
    value = data.get(field)
    if not isinstance(value, str) or value not in allowed:
        allowed_text = ", ".join(allowed)
        raise HttpError(
            400,
            "VALIDATION_ERROR",
            f"'{field}' must be one of: {allowed_text}.",
        )
    return value
