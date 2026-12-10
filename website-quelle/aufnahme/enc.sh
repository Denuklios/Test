#!/bin/bash
# enc.sh <frames-dir> <name> <crop w:h:x:y fürs Bett> <out-dir>
set -e
F=$1; N=$2; C=$3; O=$4
ffmpeg -y -loglevel error -framerate ${FPS:-30} -i $F/%05d.jpg -vf "scale=1280:800:flags=lanczos,format=yuv420p" -c:v libx264 -profile:v high -crf 27 -preset slow -movflags +faststart -an $O/$N-app.mp4
ffmpeg -y -loglevel error -framerate ${FPS:-30} -i $F/%05d.jpg -vf "crop=$C,scale=960:640:flags=lanczos,format=yuv420p" -c:v libx264 -profile:v high -crf 26 -preset slow -movflags +faststart -an $O/$N-bed.mp4
L=$(ls $F/*.jpg | tail -1)
ffmpeg -y -loglevel error -i $L -vf "scale=1280:800:flags=lanczos" -q:v 4 $O/$N-app.jpg
ffmpeg -y -loglevel error -i $L -vf "crop=$C,scale=960:640:flags=lanczos" -q:v 4 $O/$N-bed.jpg
