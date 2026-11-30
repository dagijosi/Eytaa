!macro NSIS_HOOK_POSTINSTALL
  ; Register EYTAA in Windows Default Apps (RegisteredApplications + Capabilities)
  WriteRegStr HKCU "Software\RegisteredApplications" "EYTAA" "Software\EYTAA\Capabilities"
  WriteRegStr HKCU "Software\EYTAA\Capabilities" "ApplicationName" "EYTAA"
  WriteRegStr HKCU "Software\EYTAA\Capabilities" "ApplicationDescription" "EYTAA - Modern Desktop Media Player"

  ; ProgID for EYTAA media files
  WriteRegStr HKCU "Software\Classes\EYTAA.MediaFile" "" "EYTAA Media File"
  WriteRegStr HKCU "Software\Classes\EYTAA.MediaFile\DefaultIcon" "" "$INSTDIR\eytaa.exe,0"
  WriteRegStr HKCU "Software\Classes\EYTAA.MediaFile\shell\open\command" "" '"$INSTDIR\eytaa.exe" "%1"'

  ; Register under Applications\eytaa.exe for Windows "Open with" menu
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe" "FriendlyAppName" "EYTAA"
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\shell\open\command" "" '"$INSTDIR\eytaa.exe" "%1"'

  ; Map supported video & audio extensions in both Capabilities and SupportedTypes
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".mp4" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".mkv" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".webm" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".avi" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".mov" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".wmv" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".flv" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".ts" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".m2ts" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".m4v" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".mp3" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".flac" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".wav" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".m4a" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".aac" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".ogg" "EYTAA.MediaFile"
  WriteRegStr HKCU "Software\EYTAA\Capabilities\FileAssociations" ".opus" "EYTAA.MediaFile"

  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".mp4" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".mkv" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".webm" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".avi" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".mov" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".wmv" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".flv" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".ts" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".m2ts" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".m4v" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".mp3" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".flac" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".wav" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".m4a" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".aac" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".ogg" ""
  WriteRegStr HKCU "Software\Classes\Applications\eytaa.exe\SupportedTypes" ".opus" ""
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  DeleteRegValue HKCU "Software\RegisteredApplications" "EYTAA"
  DeleteRegKey HKCU "Software\EYTAA"
  DeleteRegKey HKCU "Software\Classes\EYTAA.MediaFile"
  DeleteRegKey HKCU "Software\Classes\Applications\eytaa.exe"
!macroend
