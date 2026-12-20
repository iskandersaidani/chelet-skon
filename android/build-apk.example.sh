#!/usr/bin/env bash
# Exemple de reconstruction — AUCUN secret dans ce fichier.
# Definir CHELET_SKON_KEYSTORE_PASSWORD (et CHELET_SKON_KEY_PASSWORD si different)
# dans l'environnement local, jamais dans Git. Le keystore reste hors depot.
set -euo pipefail
: "${CHELET_SKON_KEYSTORE_PASSWORD:?Definir CHELET_SKON_KEYSTORE_PASSWORD localement}"
export CHELET_SKON_KEY_PASSWORD="${CHELET_SKON_KEY_PASSWORD:-$CHELET_SKON_KEYSTORE_PASSWORD}"
# Construit Chelet-Skon.apk sans Gradle : javac -> d8 -> aapt2 -> zipalign -> apksigner.
set -euo pipefail
cd "$(dirname "$0")"
export JAVA_HOME="$PWD/tools/jdk-17.0.21.1+2"
export PATH="$JAVA_HOME/bin:$PATH"
BT="$PWD/tools/android-14"
ANDROID_JAR="$PWD/tools/android-34/android.jar"
OUT="$HOME/workspace/your_files/chelet-skon-apk"
mkdir -p build/classes build/dex build/res-compiled "$OUT"

echo "== Compilation Java =="
# GameServer est compilé contre org.json bureau (mêmes signatures que
# l'org.json d'Android, qui le fournira à l'exécution) car la version
# Android déclare JSONException en exception vérifiée.
javac -encoding UTF-8 -source 8 -target 8 -cp tools/json.jar \
  -d build/classes src/tn/skon/cheletskon/GameServer.java
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$ANDROID_JAR" \
  -cp build/classes -d build/classes \
  src/tn/skon/cheletskon/MainActivity.java

echo "== Dex (d8) =="
java -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 \
  --lib "$ANDROID_JAR" --min-api 24 --output build/dex \
  $(find build/classes -name '*.class')

echo "== Ressources et manifeste (aapt2) =="
"$BT/aapt2" compile --dir res -o build/res-compiled/res.zip
"$BT/aapt2" link -I "$ANDROID_JAR" \
  --manifest AndroidManifest.xml \
  -A assets \
  -o build/unsigned.apk \
  build/res-compiled/res.zip

echo "== Ajout du dex =="
(cd build/dex && zip -q ../unsigned.apk classes.dex)

echo "== Alignement =="
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk

if [ ! -f build/chelet-skon.keystore ]; then
  echo "== Création de la clé de signature (locale, auto-signée) =="
  keytool -genkeypair -keystore build/chelet-skon.keystore \
    -alias chelet-skon -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$CHELET_SKON_KEYSTORE_PASSWORD" -keypass "$CHELET_SKON_KEY_PASSWORD" \
    -dname "CN=Chelet Skon, O=Skon, C=TN" >/dev/null 2>&1
fi

echo "== Signature =="
java -jar "$BT/lib/apksigner.jar" sign \
  --ks build/chelet-skon.keystore --ks-pass env:CHELET_SKON_KEYSTORE_PASSWORD \
  --key-pass env:CHELET_SKON_KEY_PASSWORD \
  --out "$OUT/Chelet-Skon.apk" build/aligned.apk

echo "== Vérification =="
java -jar "$BT/lib/apksigner.jar" verify --verbose "$OUT/Chelet-Skon.apk"
"$BT/aapt2" dump badging "$OUT/Chelet-Skon.apk" | head -8
ls -la "$OUT/Chelet-Skon.apk"
unzip -l "$OUT/Chelet-Skon.apk"
