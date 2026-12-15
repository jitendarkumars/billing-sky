#!/bin/sh
# copy the shared rules next to the handler so the Lambda bundle is self-contained (the AWS SDK v3 ships with the nodejs22.x runtime)
cd "$(dirname "$0")" && rm -rf build && mkdir build && cp handler.js ../core.js ../shots.js ../terrain.js ../weather.js build/
