param([int]$Threads=16)

$ErrorActionPreference = "Continue"
$start = Get-Date
$PWDstr = (Get-Location).Path

$CfrJar = "$env:TEMP\cfr-0.152.jar"
$jdkHome = "C:\Program Files\Eclipse Adoptium\jdk-17.0.19.10-hotspot"
$javac = "$jdkHome\bin\javac.exe"
$origClasses = "$PWDstr\scratch\sklauncher-main"
$decompDir = "$PWDstr\scratch\rebrand_src"
$buildDir = "$PWDstr\scratch\rebrand_build"
$finalJar = "$PWDstr\MLauncherFX.jar"
$jfxLib = "$env:TEMP\openjfx-17\javafx-sdk-17.0.14\lib"

Write-Output "=== MLauncher Final Rebrand ==="

# Clean
Remove-Item -Recurse -Force $decompDir, $buildDir -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $decompDir | Out-Null
New-Item -ItemType Directory -Force -Path "$buildDir\classes" | Out-Null

# Phase 1: Decompile only net.minecraft.launcher
Write-Output "`n[1] Decompiling net.minecraft.launcher..."
$classFiles = Get-ChildItem -Recurse -Path "$origClasses\net\minecraft\launcher" -Filter "*.class"
Write-Output "  Files: $($classFiles.Count)"
$classFiles | ForEach-Object -Parallel {
    $cfr = $using:CfrJar
    $dDir = $using:decompDir
    $oDir = $using:origClasses
    $cp = $_.FullName
    $rel = $cp.Substring($oDir.Length).TrimStart('\')
    $jp = "$dDir\$rel" -replace '\.class$', '.java'
    $jd = Split-Path $jp -Parent
    if (-not (Test-Path $jd)) { [System.IO.Directory]::CreateDirectory($jd) | Out-Null }
    & "java" -jar $cfr $cp --outputdir $dDir --silent true 2>&1 | Out-Null
} -ThrottleLimit $Threads

$javaFiles = Get-ChildItem -Recurse -Filter "*.java" $decompDir
Write-Output "  Decompiled: $($javaFiles.Count) files"

# Phase 2: Rebrand (targeted, no package name changes)
Write-Output "`n[2] Rebranding..."
$reps = @(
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
$rCount = 0
foreach ($f in $javaFiles) {
    $c = [System.IO.File]::ReadAllText($f.FullName)
    $ch = $false
    foreach ($r in $reps) { if ($c.Contains($r[0])) { $c = $c.Replace($r[0], $r[1]); $ch = $true } }
    if ($ch) { [System.IO.File]::WriteAllText($f.FullName, $c); $rCount++ }
}
Write-Output "  Rebranded: $rCount files"

# Strip JetBrains annotations
Write-Output "`n[3] Stripping JetBrains annotations..."
$sCount = 0
foreach ($f in $javaFiles) {
    $c = [System.IO.File]::ReadAllText($f.FullName); $o = $c
    $c = $c -replace '(?m)^import org\.jetbrains\.annotations\.\*;\s*\n', ''
    $c = $c -replace '(?m)^import org\.jetbrains\.annotations\.\w+;\s*\n', ''
    $c = $c -replace '@(?:NotNull|Nullable|Contract|Unmodifiable|Range|Size)\b', ''
    $c = $c -replace '@ParametersAreNonnullByDefault', ''
    if ($c -ne $o) { [System.IO.File]::WriteAllText($f.FullName, $c); $sCount++ }
}
Write-Output "  Stripped: $sCount files"

# Phase 4: Copy ALL original class files (including com.sklauncher, etc.)
Write-Output "`n[4] Copying original class files..."
Get-ChildItem -Recurse -Path $origClasses -Filter "*.class" | ForEach-Object {
    $rel = $_.FullName.Substring($origClasses.Length).TrimStart('\')
    $dest = "$buildDir\classes\$rel"
    $dir = Split-Path $dest -Parent
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Copy-Item $_.FullName $dest
}
# Copy FlatLaf if available
if (Test-Path "$PWDstr\scratch\sklauncher_extracted\com\formdev") {
    Copy-Item -Recurse -Force "$PWDstr\scratch\sklauncher_extracted\com\formdev" "$buildDir\classes\com\formdev"
}
Write-Output "  Done"

# Phase 5: Compile (only regular files, no $ inner classes)
Write-Output "`n[5] Compiling..."
$srcFiles = Get-ChildItem -Recurse -Filter "*.java" $decompDir | Where-Object { $_.Name -notlike '*$*' }
$srcList = "$buildDir\sources.txt"
$srcFiles.FullName | Set-Content $srcList
Write-Output "  Source files: $($srcFiles.Count)"

$jfxCp = (Get-ChildItem "$jfxLib\*.jar" | Select-Object -ExpandProperty FullName) -join ';'

$args = @(
    "-d", "$buildDir\classes", "-cp", "$buildDir\classes;$jfxCp",
    "--module-path", $jfxLib,
    "--add-modules", "javafx.base,javafx.controls,javafx.graphics,javafx.fxml,javafx.web",
    "-proc:none", "-Xlint:-options,-path,-unchecked",
    "--add-exports", "java.base/sun.security.util=ALL-UNNAMED",
    "--add-exports", "java.desktop/com.apple.eawt=ALL-UNNAMED",
    "--add-exports", "java.desktop/com.apple.eawt.event=ALL-UNNAMED",
    "--add-exports", "java.desktop/com.sun.java.swing.plaf.windows=ALL-UNNAMED",
    "--add-exports", "java.base/sun.net.www.protocol.http=ALL-UNNAMED",
    "--add-exports", "java.base/sun.net.www.protocol.https=ALL-UNNAMED",
    "--add-exports", "javafx.base/com.sun.javafx.event=ALL-UNNAMED",
    "--add-exports", "javafx.controls/com.sun.javafx.scene.control=ALL-UNNAMED",
    "--add-exports", "javafx.controls/com.sun.javafx.scene.control.skin=ALL-UNNAMED",
    "--add-exports", "javafx.graphics/com.sun.javafx.scene=ALL-UNNAMED",
    "--add-exports", "javafx.graphics/com.sun.javafx.stage=ALL-UNNAMED",
    "--add-opens", "java.base/java.lang=ALL-UNNAMED",
    "--add-opens", "java.base/java.util=ALL-UNNAMED",
    "--add-opens", "java.base/java.io=ALL-UNNAMED",
    "-encoding", "UTF-8", "@$srcList"
)

$sw = [Diagnostics.Stopwatch]::StartNew()
$result = & $javac $args 2>&1
$sw.Stop()
Write-Output "  Time: $($sw.Elapsed.TotalSeconds)s"

$errors = @($result | Select-String -Pattern "error:")
if ($errors.Count -eq 0) {
    Write-Output "  [SUCCESS] All files compiled!"
} else {
    Write-Output "  [WARN] $($errors.Count) errors in some files (using original .class files)"
    $result | Out-File "$buildDir\compile.log" -Encoding UTF8
    # Show which files fail
    [regex]::Matches(($result | Out-String), '[A-Z]:\\(?:[^\\\n]+\\)+[^\\\n]+\.java') | 
        ForEach-Object { $_.Value } | Sort-Object -Unique | ForEach-Object { 
            Write-Output "    $_" -replace '^.*scratch\\rebrand_src\\', '  '
        }
}

# Phase 6: Build JAR (all class files, original + newly compiled)
Write-Output "`n[6] Building MLauncherFX.jar..."
Push-Location "$buildDir\classes"
& "$jdkHome\bin\jar" cf $finalJar .
Pop-Location
$size = (Get-Item $finalJar).Length / 1MB
Write-Output "  Created: MLauncherFX.jar ($([math]::Round($size,2)) MB)"

$elapsed = (Get-Date) - $start
Write-Output "`n=== DONE in $([math]::Round($elapsed.TotalSeconds,1))s ==="
