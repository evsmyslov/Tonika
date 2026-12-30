"""Bundle the standalone tuner, then align, sign and verify a release APK."""
from hashlib import sha256
import os
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

ANDROID = Path(__file__).resolve().parent
ROOT = ANDROID.parent
SDK = Path(os.environ["ANDROID_HOME"])
TOOLS = Path(os.environ.get("TONIKA_BUILD_TOOLS", SDK / "build-tools/36.0.0"))
API = SDK / "platforms/android-36/android.jar"
JDK = Path(os.environ["JAVA_HOME"]) / "bin"
KEY = Path(os.environ["TONIKA_KEYSTORE"]).resolve()
EXE = ".exe" if os.name == "nt" else ""
SIGNER = [JDK / ("java" + EXE), "-jar", TOOLS / "lib/apksigner.jar"]
OUTPUT = ANDROID / "releases/Tonika.apk"


def execute(*cmd):
    run(cmd, cwd=ROOT, check=True)


def build(work):
    classes, dex = work / "classes", work / "dex"
    classes.mkdir()
    dex.mkdir()
    aapt2 = TOOLS / ("aapt2" + EXE)
    align = TOOLS / ("zipalign" + EXE)
    resources = work / "resources.zip"
    base = work / "base.apk"
    aligned = work / "aligned.apk"
    signed = work / OUTPUT.name
    execute(aapt2, "compile", "--dir", ANDROID / "res", "-o", resources)
    execute(aapt2, "link", "-I", API, "--manifest", ANDROID / "AndroidManifest.xml",
            "-o", base, resources)
    execute(JDK / ("javac" + EXE), "-encoding", "UTF-8", "--release", "8",
            "-classpath", API, "-d", classes, *sorted((ANDROID / "src").rglob("*.java")))
    execute(JDK / ("java" + EXE), "-cp", TOOLS / "lib/d8.jar", "com.android.tools.r8.D8",
            "--release", "--min-api", "26", "--lib", API, "--output", dex,
            *sorted(classes.rglob("*.class")))
    with ZipFile(base, "a", compression=ZIP_DEFLATED) as archive:
        for file in sorted(dex.glob("*.dex")):
            archive.write(file, file.name)
        archive.write(ROOT / "Tonika.html", "assets/Tonika.html")
    execute(align, "-f", "4", base, aligned)
    execute(*SIGNER, "sign", "--ks", KEY, "--ks-key-alias", "tonika",
            "--ks-pass", "env:TONIKA_STORE_PASS", "--key-pass", "env:TONIKA_STORE_PASS",
            "--v4-signing-enabled", "false", "--out", signed, aligned)
    execute(*SIGNER, "verify", "--verbose", "--print-certs", signed)
    execute(align, "-c", "4", signed)
    with ZipFile(signed) as archive:
        if (archive.testzip() or "classes.dex" not in archive.namelist()
                or archive.read("assets/Tonika.html") != (ROOT / "Tonika.html").read_bytes()):
            raise RuntimeError("APK payload verification failed")
    digest = sha256(signed.read_bytes()).hexdigest()
    OUTPUT.parent.mkdir(exist_ok=True)
    signed.replace(OUTPUT)
    OUTPUT.with_suffix(".apk.sha256").write_bytes(f"{digest}  {OUTPUT.name}\n".encode())
    print(f"{OUTPUT}  SHA-256 {digest}")


if __name__ == "__main__":
    if not KEY.is_file() or not os.environ.get("TONIKA_STORE_PASS"):
        raise SystemExit("Provide TONIKA_KEYSTORE and TONIKA_STORE_PASS to sign this build")
    if KEY.is_relative_to(ROOT):
        raise SystemExit("Keep your signing key outside the Git repository")
    (ANDROID / "build").mkdir(exist_ok=True)
    with TemporaryDirectory(dir=ANDROID / "build") as temp:
        build(Path(temp))
