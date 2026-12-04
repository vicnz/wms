; Add a custom Welcome Page (disabled by default in electron-builder)
!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "Welcome to WMS"
  !define MUI_WELCOMEPAGE_TEXT "This wizard will guide you through the installation.$\r$\n$\r$\nClick Next to continue."
  !insertmacro MUI_PAGE_WELCOME
!macroend

!macro customInstall
  ${If} $installMode == "all"
    DetailPrint "Installing for all users..."
  ${Else}
    DetailPrint "Installing for current user only..."
  ${EndIf}
  
  MessageBox MB_OK "Custom step completed!"
!macroend