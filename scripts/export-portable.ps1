$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
Push-Location $root

try {
    $pkg = Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json
    $version = $pkg.version

    $nodeDir = 'C:\Program Files\nodejs'
    $cargoBin = Join-Path $env:USERPROFILE '.cargo\bin'
    if (Test-Path $nodeDir) { $env:Path = "$nodeDir;$env:Path" }
    if (Test-Path $cargoBin) { $env:Path = "$cargoBin;$env:Path" }

    Write-Host '[1/3] Building frontend...'
    npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed.' }

    Write-Host '[2/3] Building DisQuest.exe (release)...'
    $vcvars = 'C:\Program Files\Microsoft Visual Studio\18\Community\VC\Auxiliary\Build\vcvars64.bat'
    if (-not (Get-Command link.exe -ErrorAction SilentlyContinue) -and (Test-Path $vcvars)) {
        cmd /c "call `"$vcvars`" >nul && cargo build --release --manifest-path src-tauri\Cargo.toml"
    } else {
        cargo build --release --manifest-path src-tauri\Cargo.toml
    }
    if ($LASTEXITCODE -ne 0) { throw 'Rust release build failed.' }

    $exeSrc = Join-Path $root 'src-tauri\target\release\DisQuest.exe'
    if (-not (Test-Path $exeSrc)) { throw "Missing built binary at $exeSrc" }

    Write-Host '[3/3] Packaging portable DisQuest folder...'
    $releaseDir = Join-Path $root 'release'
    $stagingRoot = Join-Path $releaseDir 'DisQuest'
    $zipPath = Join-Path $releaseDir "DisQuest-v$version-win64.zip"

    if (Test-Path $stagingRoot) { Remove-Item -Recurse -Force $stagingRoot }
    if (Test-Path $zipPath) { Remove-Item -Force $zipPath }

    New-Item -ItemType Directory -Force -Path $stagingRoot | Out-Null
    Copy-Item -Force $exeSrc (Join-Path $stagingRoot 'DisQuest.exe')

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::CreateFromDirectory(
        $stagingRoot,
        $zipPath,
        [System.IO.Compression.CompressionLevel]::Optimal,
        $true
    )

    Write-Host "Exported folder: $stagingRoot"
    Write-Host "Exported zip:    $zipPath"
} finally {
    Pop-Location
}
