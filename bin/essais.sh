#!/bin/bash
# Entry point expected by the author's deployment tool. Runs the project's tests.
exec bash "$(dirname "$0")/../scripts/test.sh" "$@"
