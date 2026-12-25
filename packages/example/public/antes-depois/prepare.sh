#!/usr/bin/env bash
# Fetches the five source clips and cuts them into the files that the composition uses, in media/.
# The clips are free to use under the Pexels license, which does not allow handing them on as they
# are: that is why they are not part of this repository. Needs curl and ffmpeg.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p media/src
for id in 37754236 8608578 6201662 4796945 7487668; do
	[ -s "media/src/$id.mp4" ] || curl -sSfL -A 'Mozilla/5.0' -o "media/src/$id.mp4" "https://www.pexels.com/download/video/$id/"
done

# name source start(s) frames center-of-the-vertical-crop correction
# A file that is already there is kept: delete it to make it again.
# Every source frame becomes one frame of 30 fps: a little faster than shot, and without judder.
cut() {
	local name=$1 id=$2 start=$3 frames=$4 cx=$5 fix=$6
	local in=(-ss "$start" -i "media/src/$id.mp4")
	local out=(-an -frames:v "$frames" -r 30 -c:v libx264 -preset medium -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709)
	local speed='setpts=N/(30*TB)'
	local tall="crop=trunc(ih*9/32)*2:ih:max(0\,min(iw-ih*9/16\,iw*$cx-ih*9/32)):0,scale=1080:1920:flags=lanczos,unsharp=5:5:0.35"
	[ -s "media/$name-raw.mp4" ] || ffmpeg -loglevel error -y "${in[@]}" -vf "$speed,$tall" "${out[@]}" -crf 17 "media/$name-raw.mp4" &
	[ -s "media/$name.mp4" ] || ffmpeg -loglevel error -y "${in[@]}" -vf "$speed,$tall,$fix,format=gbrp,lut3d=grade.cube,vignette=PI/5,format=yuv420p" "${out[@]}" -crf 17 "media/$name.mp4" &
	[ -s "media/$name-wide.mp4" ] || ffmpeg -loglevel error -y "${in[@]}" -vf "$speed,crop=min(iw\,trunc(ih*8/9)*2):ih,scale=640:360:flags=lanczos" "${out[@]}" -crf 20 "media/$name-wide.mp4" &
	wait
}
cut roast 37754236 2.0 150 0.47 'eq=gamma=1.5:brightness=0.025'
cut beans 8608578 0.9 150 0.50 'eq=contrast=1.05'
cut grind 6201662 0.0 135 0.46 'eq=gamma=1.02:saturation=0.96'
cut espresso 4796945 0.5 150 0.545 'eq=gamma=1.16:brightness=0.01'
cut pour 7487668 27.0 150 0.645 'eq=brightness=-0.035:gamma=0.92:contrast=1.03'
cut art 7487668 41.4 150 0.645 'eq=brightness=-0.035:gamma=0.92:contrast=1.03'
# the whole width of the espresso, as tall as the picture, to show how it gets reframed
[ -s media/espresso-full.mp4 ] || ffmpeg -loglevel error -y -ss 0.5 -i media/src/4796945.mp4 -vf 'setpts=N/(30*TB),scale=-2:1920:flags=lanczos' -an -frames:v 150 -r 30 -c:v libx264 -preset medium -pix_fmt yuv420p -crf 18 media/espresso-full.mp4
