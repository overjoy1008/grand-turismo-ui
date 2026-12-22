param([switch]$Capture)
$ErrorActionPreference = 'Stop'
$root = if ($env:UE58_ROOT) { $env:UE58_ROOT } else { "$env:ProgramFiles\Epic Games\UE_5.8" }
$project = Join-Path $PSScriptRoot 'MapleDrive.uproject'
$saved = Join-Path $PSScriptRoot 'Saved'
& "$root\Engine\Build\BatchFiles\Build.bat" MapleDriveEditor Win64 Development "-Project=$project" -WaitMutex -NoHotReloadFromIDE -MaxParallelActions=2 -NoUBA
if ($LASTEXITCODE) { throw "Unreal build failed ($LASTEXITCODE)" }
$log = 'Maple-' + [Guid]::NewGuid().ToString('N') + '.log'
$flags = @('"' + $project + '"') + @('-game','-RenderOffscreen','-windowed','-ResX=1280','-ResY=720',
    '-unattended','-NoSplash','-NoLiveCoding','-NoHMD','-NoSound','-NoScreenMessages',"-Log=$log",'-MapleVerify')
if ($Capture) { $flags += '-MapleCapture' }
$process = Start-Process -FilePath "$root\Engine\Binaries\Win64\UnrealEditor-Cmd.exe" -ArgumentList $flags -WindowStyle Hidden -PassThru
if (!$process.WaitForExit(300000)) {
    $process.Kill()
    throw "Unreal validation timed out. Check Saved\Logs\$log"
}
$results = Get-Content "$saved\Logs\$log" | Select-String 'Display: Maple ' | ForEach-Object { $_.Line.Split(']')[-1] }
$results
$success = if ($Capture) { 'PASS keyboard first turn' } else { 'finished failures=0' }
if ($process.ExitCode -or !($results -match $success)) { throw "Validation failed. Check Saved\Logs\$log" }
if ($Capture) {
    & ffmpeg -hide_banner -loglevel error -y -framerate 30 -i "$saved\run-%04d.png" -f s16le -ar 24000 -ac 1 -i "$saved\run.pcm" -t 15 -c:v libx264 -pix_fmt yuv420p -crf 17 -movflags +faststart -c:a aac -b:a 128k "$saved\MapleDrive.mp4"
    if ($LASTEXITCODE) { throw "Video encode failed ($LASTEXITCODE)" }
}
