param(
    [string]$SdkRoot = $(if ($env:ANDROID_HOME) { $env:ANDROID_HOME } elseif ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } else { Join-Path $env:LOCALAPPDATA 'Android/Sdk' }),
    [string]$SigningKey = $env:DUONG_VIET_SIGNING_KEY,
    [string]$SigningPasswordFile = $env:DUONG_VIET_SIGNING_PASSWORD_FILE
)

$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$tools = Join-Path $SdkRoot 'build-tools/35.0.1'
$platform = Join-Path $SdkRoot 'platforms/android-35/android.jar'
if (-not $SigningKey -or -not $SigningPasswordFile) {
    throw 'Set -SigningKey and -SigningPasswordFile to the original Android signing files.'
}
$SigningKey = (Resolve-Path -LiteralPath $SigningKey).Path
$SigningPasswordFile = (Resolve-Path -LiteralPath $SigningPasswordFile).Path
foreach ($path in @($platform, "$tools/aapt2.exe", "$tools/d8.bat", "$tools/zipalign.exe", "$tools/apksigner.bat")) {
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        throw "Missing $path. Install Android SDK Platform 35 and Build-Tools 35.0.1."
    }
}

function Invoke-BuildCommand {
    param([string]$Command, [string[]]$Arguments)
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Command exited with code $LASTEXITCODE." }
}

$buildRoot = (New-Item -ItemType Directory -Path "$PSScriptRoot/.build" -Force).FullName
$build = Join-Path $buildRoot ("duong-viet-build-" + [guid]::NewGuid())
$manifest = Join-Path $PSScriptRoot 'AndroidManifest.xml'
[xml]$manifestXml = Get-Content -LiteralPath $manifest -Raw
$version = $manifestXml.manifest.GetAttribute('versionName', 'http://schemas.android.com/apk/res/android')
$output = Join-Path $project "artifacts/Duong-Viet-$version.apk"

Push-Location $project
try {
    Invoke-BuildCommand node.exe @("$PSScriptRoot/build-inline.mjs", $project, "$build/site")
    New-Item -ItemType Directory -Path "$build/classes" -Force | Out-Null
    Copy-Item -LiteralPath $platform -Destination "$build/android.jar"
    Invoke-BuildCommand "$tools/aapt2.exe" @('compile', '--dir', "$PSScriptRoot/res", '-o', "$build/resources.zip")
    Invoke-BuildCommand "$tools/aapt2.exe" @(
        'link', '-o', "$build/unsigned.apk", '-I', $platform, '--manifest', $manifest,
        '-R', "$build/resources.zip"
    )
    Invoke-BuildCommand javac.exe @('--release', '8', '-encoding', 'UTF-8', '-classpath', "$build/android.jar", '-d', "$build/classes", "$PSScriptRoot/src/MainActivity.java")
    Invoke-BuildCommand jar.exe @('cf', "$build/classes.jar", '-C', "$build/classes", '.')
    Invoke-BuildCommand "$tools/d8.bat" @('--min-api', '23', '--lib', "$build/android.jar", '--output', $build, "$build/classes.jar")

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $apk = [IO.Compression.ZipFile]::Open("$build/unsigned.apk", 'Update')
    try {
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($apk, "$build/classes.dex", 'classes.dex') | Out-Null
        # Android asset paths use forward slashes, including in APKs built on Windows.
        $webRoot = Join-Path $build 'site'
        foreach ($file in Get-ChildItem -LiteralPath $webRoot -Recurse -File) {
            $relative = [IO.Path]::GetRelativePath($webRoot, $file.FullName).Replace('\', '/')
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($apk, $file.FullName, "assets/site/$relative") | Out-Null
        }
    } finally {
        $apk.Dispose()
    }
    Invoke-BuildCommand "$tools/zipalign.exe" @('-p', '4', "$build/unsigned.apk", "$build/aligned.apk")

    Invoke-BuildCommand "$tools/apksigner.bat" @('sign', '--ks', $SigningKey, '--ks-pass', "file:$SigningPasswordFile",
        '--out', "$build/signed.apk", "$build/aligned.apk")
    Invoke-BuildCommand "$tools/apksigner.bat" @('verify', '--verbose', "$build/signed.apk")
    New-Item -ItemType Directory -Path (Split-Path -Parent $output) -Force | Out-Null
    Copy-Item -LiteralPath "$build/signed.apk" -Destination $output -Force
    Write-Output $output
} finally {
    Pop-Location
    if (Test-Path -LiteralPath $build) {
        $resolved = (Resolve-Path -LiteralPath $build).Path
        if ((Split-Path -Parent $resolved) -eq $buildRoot -and (Split-Path -Leaf $resolved) -match '^duong-viet-build-[a-f0-9-]{36}$') {
            Remove-Item -LiteralPath $resolved -Recurse -Force
        }
    }
}
