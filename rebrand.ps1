param(
    [int]$Threads = 16,
    [string]$CfrJar = "$env:TEMP\cfr-0.152.jar",
    [string]$JdkHome = "C:\Program Files\Java\jdk-17"
)

$ErrorActionPreference = "Continue"
$start = Get-Date
$PWD = Get-Location
$PWDstr = $PWD.Path

# Use string paths everywhere (avoid Resolve-Path objects for parallel)
$origClasses = "$PWDstr\scratch\sklauncher-main"
$decompDir = "$PWDstr\scratch\rebrand_src"
$buildDir = "$PWDstr\scratch\rebrand_build"
$finalJar = "$PWDstr\MLauncherFX.jar"

# Clean previous
Remove-Item -Recurse -Force $decompDir, $buildDir -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $decompDir | Out-Null
New-Item -ItemType Directory -Force -Path "$buildDir\classes" | Out-Null
$javaBin = if (Test-Path "$JdkHome\bin\javac.exe") { "$JdkHome\bin\" } else { "" }

Write-Output "=============================================="
Write-Output " MLauncher Rebrand Script"
Write-Output " Threads: $Threads   JDK: ${javaBin}javac"
Write-Output " Date: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
Write-Output "=============================================="

function Get-Rel {
    param($Full, $Base)
    return $Full.Substring($Base.Length).TrimStart('\').TrimStart('/')
}

# ============================================================
# PHASE 1: Find targeted classes
# ============================================================
Write-Output "`n[Phase 1] Finding classes to decompile..."
$targetPackages = @("net/minecraft/launcher", "com/sklauncher")
$classFiles = @()
foreach ($pkg in $targetPackages) {
    $pkgPath = "$origClasses\$pkg"
    if (Test-Path $pkgPath) {
        $found = Get-ChildItem -Recurse -Path $pkgPath -Filter "*.class"
        $classFiles += $found
        Write-Output "  $pkg`: $($found.Count) files"
    } else {
        Write-Output "  $pkg`: NOT FOUND at $pkgPath"
    }
}
Write-Output "  Total: $($classFiles.Count) classes"

# ============================================================
# PHASE 2: Decompile with CFR in parallel
# ============================================================
Write-Output "`n[Phase 2] Decompiling $($classFiles.Count) classes ($Threads threads)..."
$decompiledCount = 0
$classFiles | ForEach-Object -Parallel {
    $cfr = $using:CfrJar
    $dDir = $using:decompDir
    $oDir = $using:origClasses
    $cp = $_.FullName
    $rel = $cp.Substring($oDir.Length).TrimStart('\')
    $jp = "$dDir\$rel" -replace '\.class$', '.java'
    $jd = [System.IO.Path]::GetDirectoryName($jp)
    if (-not (Test-Path $jd)) { [System.IO.Directory]::CreateDirectory($jd) | Out-Null }
    & "java" -jar $cfr $cp --outputdir $dDir --silent true 2>&1 | Out-Null
    if (Test-Path $jp) { return 1 } else { return 0 }
} -ThrottleLimit $Threads | ForEach-Object { $decompiledCount += $_ }

$actualJavaFiles = Get-ChildItem -Recurse -Filter "*.java" $decompDir
Write-Output "  Decompiled: $($actualJavaFiles.Count) .java files"

# ============================================================
# PHASE 3: Rebrand decompiled source
# ============================================================
Write-Output "`n[Phase 3] Rebranding source files..."
# WARNING: Don't replace "skmedix" or "Skmedix" as standalone words — they appear in package names.
# Only replace specific branding URLs (inside strings), identifiers, and display strings.
$replacements = @(
    @("SKLauncher", "MLauncher"),
    @("sklauncher", "mlauncher"),
    @('"SKL_', '"ML_'),
    @("SKL_VERSION", "ML_VERSION"),
    @('"https://api.skmedix.pl', '"https://api.mlauncher.dev'),
    @('"https://files.skmedix.pl', '"https://files.mlauncher.dev'),
    @('"https://skmedix.pl', '"https://mlauncher.dev'),
    @("discord.gg/BdCcpDZ", "discord.gg/mylauncher"),
    @("patreon.com/skmedix", "patreon.com/mlauncher"),
    @("S K L a u n c h e r", "M L a u n c h e r")
)

$rebrandCount = 0
Get-ChildItem -Recurse -Filter "*.java" $decompDir | ForEach-Object -Parallel {
    $reps = $using:replacements
    $path = $_.FullName
    $content = [System.IO.File]::ReadAllText($path)
    $changed = $false
    foreach ($r in $reps) {
        if ($content.Contains($r[0])) {
            $content = $content.Replace($r[0], $r[1])
            $changed = $true
        }
    }
    if ($changed) {
        [System.IO.File]::WriteAllText($path, $content)
        return 1
    }
    return 0
} -ThrottleLimit $Threads | ForEach-Object { $rebrandCount += $_ }

Write-Output "  Rebranded: $rebrandCount files"

# ============================================================
# PHASE 4: Copy ALL original class files (compiled replaces originals)
# ============================================================
Write-Output "`n[Phase 4] Copying all original class files..."
$copiedTotal = 0
foreach ($file in (Get-ChildItem -Recurse -Path $origClasses -Filter "*.class")) {
    $rel = $file.FullName.Substring($origClasses.Length).TrimStart('\')
    $dest = "$buildDir\classes\$rel"
    $dir = Split-Path $dest -Parent
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Copy-Item $file.FullName $dest
    $copiedTotal++
}
Write-Output "  Copied: $copiedTotal class files"

# ============================================================
# PHASE 5: Compile rebranded source
# ============================================================
Write-Output "`n[Phase 5] Compiling rebranded source..."
$sourceFiles = Get-ChildItem -Recurse -Filter "*.java" $decompDir | Where-Object { $_.Name -notlike '*$*' }
Write-Output "  Source files: $($sourceFiles.Count) (excluding inner class files)"

if ($sourceFiles.Count -eq 0) {
    Write-Output "  ERROR: No source files found!"
    exit 1
}

$srcList = "$buildDir\sources.txt"
$sourceFiles.FullName | Set-Content $srcList

$javac = "${javaBin}javac"
$cp = "$buildDir\classes"
$out = "$buildDir\classes"

$javacArgs = @(
    "-d", $out, "-cp", $cp,
    "-proc:none", "-Xlint:-options,-path",
    "--add-exports", "java.base/sun.security.util=ALL-UNNAMED",
    "--add-exports", "java.desktop/com.apple.eawt=ALL-UNNAMED",
    "--add-exports", "java.desktop/com.apple.eawt.event=ALL-UNNAMED",
    "--add-exports", "java.desktop/com.sun.java.swing.plaf.windows=ALL-UNNAMED",
    "--add-opens", "java.base/java.lang=ALL-UNNAMED",
    "--add-opens", "java.base/java.util=ALL-UNNAMED",
    "--add-opens", "java.base/java.io=ALL-UNNAMED",
    "-encoding", "UTF-8",
    "@$srcList"
)

Write-Output "  Running javac..."
$compileResult = & $javac $javacArgs 2>&1
$compileSuccess = $LASTEXITCODE -eq 0

if ($compileSuccess) {
    Write-Output "  [SUCCESS] Compilation complete!"
} else {
    Write-Output "  [ERRORS] Compilation failed"
    $errorLines = @($compileResult | Select-String -Pattern "error:")
    $warningLines = @($compileResult | Select-String -Pattern "warning:")
    Write-Output "  Errors: $($errorLines.Count), Warnings: $($warningLines.Count)"
    $compileResult | Out-File "$buildDir\compile_errors.log" -Encoding UTF8
    Write-Output "  Log: $buildDir\compile_errors.log"
    Write-Output "`n  === First 30 errors ==="
    $errorLines | Select-Object -First 30 | ForEach-Object {
        $line = $_.Line
        if ($line.Length -gt 160) { $line = $line.Substring(0,157) + "..." }
        Write-Output "  $line"
    }
}

# ============================================================
# PHASE 6: Create final JAR
# ============================================================
if ($compileSuccess) {
    Write-Output "`n[Phase 6] Building final JAR..."
    foreach ($file in (Get-ChildItem -Recurse -Path $origClasses | Where-Object { -not $_.PSIsContainer })) {
        $ext = $file.Extension.ToLower()
        if ($ext -ne '.class') {
            $rel = $file.FullName.Substring($origClasses.Length).TrimStart('\')
            $dest = "$buildDir\classes\$rel"
            $dir = Split-Path $dest -Parent
            if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
            if (-not (Test-Path $dest)) { Copy-Item $file.FullName $dest }
        }
    }
    Push-Location "$buildDir\classes"
    & "${javaBin}jar" cf $finalJar .
    Pop-Location
    $jarSize = (Get-Item $finalJar).Length / 1MB
    Write-Output "  Created: MLauncherFX.jar ($([math]::Round($jarSize,2)) MB)"
}

# Summary
$elapsed = (Get-Date) - $start
Write-Output "`n=============================================="
Write-Output " DONE in $([math]::Round($elapsed.TotalSeconds,1))s"
Write-Output " Decompiled: $($actualJavaFiles.Count) .java files"
Write-Output " Rebranded: $rebrandCount files"
Write-Output " Compilation: $(if($compileSuccess){'SUCCESS'}else{'FAILED'})"
Write-Output "=============================================="
