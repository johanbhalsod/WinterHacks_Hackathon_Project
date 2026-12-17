import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from common.http import HttpError, parse_json_body  # noqa: E402
from common.validation import (  # noqa: E402
    ITEM_TYPES,
    URGENCIES,
    require_enum,
    require_positive_int,
    require_string,
)


class ValidationTests(unittest.TestCase):
    def test_require_string_rejects_blank(self):
        with self.assertRaises(HttpError) as ctx:
            require_string({"donorName": "   "}, "donorName")
        self.assertEqual(ctx.exception.status_code, 400)
        self.assertEqual(ctx.exception.error, "VALIDATION_ERROR")

    def test_require_positive_int_rejects_bool_and_zero(self):
        for value in (True, 0, -5, "10", 1.5, None):
            with self.subTest(value=value):
                with self.assertRaises(HttpError):
                    require_positive_int({"quantity": value}, "quantity")

    def test_require_enum_rejects_unknown(self):
        require_enum({"itemType": "blankets"}, "itemType", ITEM_TYPES)
        with self.assertRaises(HttpError):
            require_enum({"itemType": "gloves"}, "itemType", ITEM_TYPES)
        require_enum({"urgency": "critical"}, "urgency", URGENCIES)

    def test_parse_json_body_handles_empty_and_invalid(self):
        self.assertEqual(parse_json_body({"body": None}), {})
        self.assertEqual(parse_json_body({"body": "{}"}), {})
        with self.assertRaises(HttpError) as ctx:
            parse_json_body({"body": "not-json"})
        self.assertEqual(ctx.exception.error, "INVALID_JSON")
        with self.assertRaises(HttpError):
            parse_json_body({"body": "[1, 2]"})

    def test_parse_json_body_decodes_base64(self):
        import base64

        encoded = base64.b64encode(b'{"volunteerName": "Aarav"}').decode()
        body = parse_json_body({"body": encoded, "isBase64Encoded": True})
        self.assertEqual(body, {"volunteerName": "Aarav"})


if __name__ == "__main__":
    unittest.main()
