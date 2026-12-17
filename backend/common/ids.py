"""ID generation with contract-compatible prefixes."""

import uuid


def new_id(prefix):
    return f"{prefix}_{uuid.uuid4().hex[:12]}"
