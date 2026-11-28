#!/bin/bash
# usage: shot.sh out.png "query"
timeout 60 google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --window-size=1920,1080 --virtual-time-budget=7000 --screenshot="$1" "http://localhost:8765/index.html?r=$RANDOM&$2" 2>&1 | tail -1
