#!/bin/sh
cd "$(dirname "$0")"
OPEN=--open
while :; do node server/server.js $OPEN; [ $? -eq 3 ] || break; OPEN=; done
