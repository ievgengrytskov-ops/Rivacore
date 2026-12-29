cd "$(dirname "$0")"; export GEO=1
for a in "$@"; do t=$(date +%s); case $a in truck) set -- truck.py -- gold 230 1;; *) set -- scene.py -- $a 96 1;; esac; ./blender/blender.exe -b --factory-startup -P "$@" > log-geo-$a.txt 2>&1; echo "$a $(( $(date +%s)-t ))s $(grep -cE 'Traceback|Error' log-geo-$a.txt)"; done; echo GEODONE
