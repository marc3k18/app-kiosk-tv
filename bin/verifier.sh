#!/bin/bash
# Entry point expected by the author's deployment tool. Checks the published dashboard.
exec bash "$(dirname "$0")/../scripts/check-live.sh" "$@"
