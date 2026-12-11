#!/bin/bash
# Baut libnordryan.so (Ryan-Stimme, qwentts.cpp) für arm64-Handys nach app/src/main/jniLibs.
# Braucht das Android-NDK (sdkmanager "ndk;27.2.12479018" "cmake;3.22.1").
set -e
cd "$(dirname "$0")"
QWENTTS_REV=2edb35f87b709a070b2d5379f77e5c52a1daa585
SDK=${ANDROID_HOME:-/opt/android-sdk}
NDK=${ANDROID_NDK:-$SDK/ndk/27.2.12479018}
CMAKE=$SDK/cmake/3.22.1/bin/cmake
W=${TMPDIR:-/tmp}/nordryan-build
if [ ! -d "$W/qwentts.cpp/.git" ]; then
  rm -rf "$W"; mkdir -p "$W"
  git clone -q https://github.com/ServeurpersoCom/qwentts.cpp.git "$W/qwentts.cpp"
fi
(cd "$W/qwentts.cpp" && git fetch -q origin && git checkout -q $QWENTTS_REV && git submodule update -q --init --recursive)
rm -rf "$W/out"
$CMAKE -S . -B "$W/out" -G Ninja -DCMAKE_MAKE_PROGRAM=$SDK/cmake/3.22.1/bin/ninja \
  -DCMAKE_TOOLCHAIN_FILE=$NDK/build/cmake/android.toolchain.cmake -DANDROID_ABI=arm64-v8a -DANDROID_PLATFORM=android-29 \
  -DANDROID_STL=c++_static -DCMAKE_BUILD_TYPE=Release -DQWENTTS="$W/qwentts.cpp" -DGGML_SOURCE_DIR="$W/qwentts.cpp/ggml" \
  -DGGML_CPU_ARM_ARCH=armv8.2-a+dotprod+fp16
$CMAKE --build "$W/out" --target nordryan -j "$(nproc)"
mkdir -p ../app/src/main/jniLibs/arm64-v8a
$NDK/toolchains/llvm/prebuilt/linux-x86_64/bin/llvm-strip -o ../app/src/main/jniLibs/arm64-v8a/libnordryan.so "$W/out/libnordryan.so"
ls -la ../app/src/main/jniLibs/arm64-v8a/
