"""DynamoDB table access."""

import boto3

from common import config

_resource = None


def _dynamodb():
    global _resource
    if _resource is None:
        _resource = boto3.resource("dynamodb")
    return _resource


def donations_table():
    return _dynamodb().Table(config.DONATIONS_TABLE)


def requests_table():
    return _dynamodb().Table(config.REQUESTS_TABLE)


def deliveries_table():
    return _dynamodb().Table(config.DELIVERIES_TABLE)


def scan_all(table):
    """Scan a table, following LastEvaluatedKey until all items are read."""
    items = []
    response = table.scan()
    items.extend(response.get("Items", []))
    while "LastEvaluatedKey" in response:
        response = table.scan(ExclusiveStartKey=response["LastEvaluatedKey"])
        items.extend(response.get("Items", []))
    return items
