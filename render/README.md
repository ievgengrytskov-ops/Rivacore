# 3D scenes for designs 2 and 4

The pickup, the drone, the six sites, the soil layers and the pipes are our own scenes, rendered with Blender 4.5 (Cycles, CPU).
Ground materials, rocks, trees and a few props are scans from [Poly Haven](https://polyhaven.com), licence CC0. The sites are invented, they are not Rivacore projects. The logo on the roof is the original file.

    python dl.py                                                     # materials and props into tex/ and mod/ (about 800 MB)
    blender -b --factory-startup -P truck.py -- day 230 64           # day | wet | snow | gold, pixels per metre, samples
    blender -b --factory-startup -P scene.py -- s1 96 40             # s1 … s6, under (72 32), soil1 … soil4 (96 28)
    blender -b --factory-startup -P drone.py -- body                 # body | prop
    blender -b --factory-startup -P pipes.py
    cd .. && node scripts/ride-assets.mjs render/out                 # copies the results into src/assets/ride/

Design 4 also needs the shape of the ground and of the pickup (height, relief, water, lamps). They come from the same scenes, as data passes:

    bash geo.sh s1 s2 s3 s4 s5 s6 truck                              # writes render/geo/*.exr; expects Blender in render/blender/
    python pack.py . geo s1 s2 s3 s4 s5 s6 truck                     # one grey sheet per scene; needs numpy and opencv-python
    cd .. && node scripts/geo-assets.mjs render/geo                  # packs the sheets into src/assets/ride/geo-*.webp

One picture takes 5 to 13 minutes on a laptop CPU. `plan.py` traces the line plan of design 1 from the dam photo; run it from the project folder.
