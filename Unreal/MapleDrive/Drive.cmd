@echo off
setlocal
if not defined UE58_ROOT set "UE58_ROOT=%ProgramFiles%\Epic Games\UE_5.8"
set "ENGINE=%UE58_ROOT%\Engine"
set "PROJECT=%~dp0MapleDrive.uproject"
if not exist "%ENGINE%\Binaries\Win64\UnrealEditor.exe" (
  echo UE 5.8 was not found. Set UE58_ROOT to your UE_5.8 directory.
  pause
  exit /b 1
)
call "%ENGINE%\Build\BatchFiles\Build.bat" MapleDriveEditor Win64 Development -Project="%PROJECT%" -WaitMutex -NoHotReloadFromIDE -MaxParallelActions=2 -NoUBA
if errorlevel 1 (
  echo Maple Drive build failed. Check the build log above.
  pause
  exit /b 1
)
start "" "%ENGINE%\Binaries\Win64\UnrealEditor.exe" "%PROJECT%" -game -windowed -ResX=1600 -ResY=900 -NoSplash -NoLiveCoding -NoScreenMessages
