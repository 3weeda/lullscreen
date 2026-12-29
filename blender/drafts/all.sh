#!/bin/bash
# Renders every draft: all.sh <folder> [width] [samples] [names...]
cd "$(dirname "$0")"; OUT=$1 W=${2:-1600} N=${3:-48}; shift 3
B=/Applications/Blender.app/Contents/MacOS/Blender
for s in ${@:-train_seats fireside snow_cabin sea_desk morning_kitchen space_station}; do
  for v in 1 2 3; do $B -b --factory-startup -P $s.py -- $v "$OUT/$s-$v.png" $W $N 2>&1 | grep -E "Error|DONE" & done; wait
done
