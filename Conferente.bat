@echo off
rem (c) 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
chcp 65001 >nul
title Conferente
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo O Conferente precisa do Node.js, que é gratuito e não está neste computador.
  echo Vou abrir a página dele. Baixe a versão LTS, instale e abra o Conferente de novo.
  start "" "https://nodejs.org/pt/download"
  pause
  exit /b 1
)

node -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit(a>22 || (a===22 && b>=18) ? 0 : 1)"
if errorlevel 1 (
  echo O Node.js deste computador é antigo. O Conferente precisa da versão 22.18 ou mais nova.
  echo Vou abrir a página dele. Baixe a versão LTS, instale e abra o Conferente de novo.
  start "" "https://nodejs.org/pt/download"
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Preparando o Conferente pela primeira vez. Leva um minuto e precisa de internet.
  call npm ci --omit=dev --no-audit --no-fund
  if errorlevel 1 (
    echo Não deu certo. Confira a internet e abra o Conferente de novo.
    pause
    exit /b 1
  )
)

if not exist "loja\conferente.ini" (
  node src\cli\main.ts conferir
  echo Vou abrir o arquivo no Bloco de Notas. Salve e feche para continuar.
  notepad "loja\conferente.ini"
)

node src\cli\main.ts vigiar
pause
