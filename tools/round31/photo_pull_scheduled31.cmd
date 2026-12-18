@echo off
rem Runs minimized so the window is out of the way; closing it stops the pull.
if "%OMNI_SCHEDULED_HIDDEN31%"=="1" goto :run_hidden31
if /i not "%~1"=="min" (start "Omni photo pull - leave open" /min cmd /c ""%~f0" min" & exit /b)
:run_hidden31
cd /d "C:\Users\Tom Mitchell\AppData\Local\OmniJobBoard"
echo ==== %date% %time% >> "C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents\Marketing\Social Media\BuildOps Photos\_script\photo_pull-log.txt"
"C:\Users\Tom Mitchell\AppData\Local\Programs\Python\Python312\python.exe" "C:\Users\Tom Mitchell\AppData\Local\OmniJobBoard\photo_pull.py" >> "C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents\Marketing\Social Media\BuildOps Photos\_script\photo_pull-log.txt" 2>&1
set "OMNI_PHOTO_EXIT31=%errorlevel%"
echo ==== exit %OMNI_PHOTO_EXIT31% %date% %time% >> "C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents\Marketing\Social Media\BuildOps Photos\_script\photo_pull-log.txt"
exit /b %OMNI_PHOTO_EXIT31%
