#!/usr/bin/env bash
set -euo pipefail

# Headless WebKit needs a running audio clock even when the oscillator
# feeds only a MediaStreamDestination. Keep the output entirely virtual.
sudo apt-get install -y --no-install-recommends pulseaudio pulseaudio-utils
pulseaudio --start --exit-idle-time=-1
pactl load-module module-null-sink sink_name=stage_test rate=48000
pactl set-default-sink stage_test
pactl info
