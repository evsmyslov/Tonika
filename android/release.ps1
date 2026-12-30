# Requires PowerShell 7 on Windows. The password is protected by Windows DPAPI.
param([switch]$CreateKey)
$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'Use build.py directly outside Windows' }
if (!$env:ANDROID_HOME -or !$env:JAVA_HOME) { throw 'Set JAVA_HOME and ANDROID_HOME' }
$vault = Join-Path $HOME '.android\tonika-signing'
$key = Join-Path $vault 'tonika.p12'
$passFile = Join-Path $vault 'password.dpapi'
$oldKey = $env:TONIKA_KEYSTORE
$oldPassword = $env:TONIKA_STORE_PASS
Push-Location (Split-Path $PSScriptRoot)
try {
    pnpm portable
    if ($LASTEXITCODE) { throw 'Could not bundle the tuner' }
    $env:TONIKA_KEYSTORE = $key
    if ($CreateKey) {
        if ((Test-Path $key) -or (Test-Path $passFile)) { throw 'A signing identity already exists' }
        New-Item -Type Directory -Force -Path $vault | Out-Null
        $random = [Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
        $env:TONIKA_STORE_PASS = [Convert]::ToBase64String($random)
        ConvertTo-SecureString $env:TONIKA_STORE_PASS -AsPlainText -Force |
            ConvertFrom-SecureString | Set-Content -LiteralPath $passFile -Encoding ascii
        & (Join-Path $env:JAVA_HOME 'bin\keytool.exe') -genkeypair -alias tonika -keyalg RSA -keysize 3072 -validity 10000 -keystore $key -storetype PKCS12 -storepass:env TONIKA_STORE_PASS -keypass:env TONIKA_STORE_PASS -dname 'CN=Tonika, OU=Android'
        if ($LASTEXITCODE) { throw 'Key generation failed' }
    } else {
        if (!(Test-Path $key) -or !(Test-Path $passFile)) { throw 'Signing identity missing' }
        $password = (Get-Content -LiteralPath $passFile -Raw).Trim() | ConvertTo-SecureString
        $env:TONIKA_STORE_PASS = [Net.NetworkCredential]::new('', $password).Password
    }
    py -3 android/build.py
    if ($LASTEXITCODE) { throw 'APK build failed' }
} finally {
    $env:TONIKA_KEYSTORE = $oldKey
    $env:TONIKA_STORE_PASS = $oldPassword
    Pop-Location
}
