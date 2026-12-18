' Existing hidden task action retained. Wait and return the actual worker status.
Set sh = CreateObject("WScript.Shell")
p = sh.ExpandEnvironmentStrings("%USERPROFILE%") & "\Apple\MobileSync\split-texts.ps1"
code = sh.Run("powershell.exe -NoProfile -ExecutionPolicy Bypass -File """ & p & """", 0, True)
WScript.Quit code
