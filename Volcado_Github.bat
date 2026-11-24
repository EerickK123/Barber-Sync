@echo off
chcp 65001 >nul
setlocal EnableExtensions EnableDelayedExpansion

:: ========================================================
:: CONFIGURACION PERSONAL
:: ========================================================
set "REPO_URL=https://github.com/EerickK123/Barber-Sync.git"
set "GIT_NAME=EerickK123"
set "GIT_EMAIL=eabautista721@gmail.com"

:: ========================================================
:: 1. CONFIGURAR IDENTIDAD DE GIT
:: ========================================================
for /f "tokens=*" %%i in ('git config --global user.name 2^>nul') do set "CURRENT_NAME=%%i"

if "!CURRENT_NAME!"=="" (
    git config --global user.name "%GIT_NAME%"
    git config --global user.email "%GIT_EMAIL%"
)

:: ========================================================
:: 2. INICIALIZAR REPOSITORIO
:: ========================================================
if not exist ".git" (
    git init -b main
    if errorlevel 1 goto ERROR_GIT

    :: Crea un commit base vacio para materializar la rama main
    git commit --allow-empty -m "chore: inicializa repositorio"
    if errorlevel 1 goto ERROR_GIT

    :: Ahora si crea develop como una rama independiente a partir de main
    git checkout -b develop
    if errorlevel 1 goto ERROR_GIT
)
:: ========================================================
:: 3. CONFIGURAR REPOSITORIO REMOTO
:: ========================================================
git remote get-url origin >nul 2>&1
if errorlevel 1 (
    git remote add origin "%REPO_URL%"
) else (
    git remote set-url origin "%REPO_URL%"
)

:: ========================================================
:: 4. ASEGURAR QUE LA RAMA DEVELOP EXISTA
::    (cubre repositorios clonados que solo traen main)
:: ========================================================
call :ASEGURAR_DEVELOP
if errorlevel 1 (
    echo.
    echo [AVISO] No se pudo preparar la rama develop. Revisa el mensaje anterior.
    pause
)

:: ========================================================
:: MENU PRINCIPAL
:: ========================================================
:MENU_PRINCIPAL
cls
echo ================================================================================
echo                         GESTOR GIT - FLUJO PERSONAL
echo ================================================================================
echo.
echo  [1] Anadir cambios a DEVELOP
echo  [2] Sincronizar / Actualizar MAIN desde DEVELOP
echo  [3] Anadir cambios directamente a MAIN
echo  [4] CORREGIR MENSAJE del ultimo commit
echo  [5] Deshacer ultimo commit en DEVELOP
echo  [6] Deshacer ultimo commit en MAIN
echo  [7] Ver estado actual e historial rapido del repositorio
echo  [8] Ayuda: Que hace cada opcion?
echo  [9] Salir
echo.
echo ================================================================================
set "opcion="
set /p "opcion=Elige una opcion (1-9): "

if "!opcion!"=="1" goto OP_DEVELOP
if "!opcion!"=="2" goto OP_SYNC
if "!opcion!"=="3" goto OP_MAIN_DIRECTO
if "!opcion!"=="4" goto OP_AMEND_FIX
if "!opcion!"=="5" goto OP_ROLLBACK_DEV
if "!opcion!"=="6" goto OP_ROLLBACK_MAIN
if "!opcion!"=="7" goto OP_STATUS
if "!opcion!"=="8" goto OP_AYUDA
if "!opcion!"=="9" goto SALIR

echo.
echo [ERROR] Opcion no valida.
pause
goto MENU_PRINCIPAL

:: ========================================================
:: SUBRUTINA: ASEGURAR QUE LA RAMA DEVELOP EXISTA
:: Devuelve 0 si develop existe al terminar, 1 si hubo un error.
:: ========================================================
:ASEGURAR_DEVELOP
:: 1) Ya existe en local: no hay nada que hacer
git show-ref --verify --quiet refs/heads/develop
if not errorlevel 1 exit /b 0

echo.
echo [INFO] La rama develop no existe en local. Preparandola...

:: 2) Existe en GitHub: traerla y crear la rama local enlazada a ella
::    (codigo 0 = existe, 2 = no existe, otro = no se pudo consultar el remoto)
git ls-remote --exit-code --heads origin develop >nul 2>&1
set "REMOTE_RC=!errorlevel!"

if "!REMOTE_RC!"=="0" (
    git fetch origin
    if errorlevel 1 exit /b 1
    git checkout -b develop --track origin/develop
    if errorlevel 1 exit /b 1
    echo [OK] Rama develop traida desde GitHub.
    exit /b 0
)

if not "!REMOTE_RC!"=="2" (
    echo [ERROR] No se pudo consultar GitHub. Revisa tu conexion o tus credenciales.
    exit /b 1
)

:: 3) No existe en ningun lado: crearla a partir de la rama actual
::    Si el repositorio todavia no tiene ningun commit, crea uno base primero
git rev-parse --verify HEAD >nul 2>&1
if errorlevel 1 (
    git commit --allow-empty -m "chore: inicializa repositorio"
    if errorlevel 1 exit /b 1
)

git checkout -b develop
if errorlevel 1 exit /b 1

echo [OK] Rama develop creada a partir de la rama actual.
exit /b 0

:: ========================================================
:: SUBRUTINA: OBTENER MENSAJE DE COMMIT
:: ========================================================
:OBTENER_MENSAJE_COMMIT
set "TAG="
set "FINAL_COMMIT="
set "commitMsg="
set "customTag="
echo.
echo --------------------------------------------------------
echo Selecciona la etiqueta para tu commit:
echo --------------------------------------------------------
echo   [1] FIX        (Correccion de errores)
echo   [2] UPDATE     (Actualizacion o mejora)
echo   [3] UPLOAD     (Subida de archivos o recursos)
echo   [4] FEAT       (Nueva funcionalidad)
echo   [5] DOCS       (Documentacion)
echo   [6] DELETE     (Eliminacion de archivos o carpetas)
echo   [7] Personalizada
echo.
set /p "tagChoice=Elige una opcion (1-7): "

if "!tagChoice!"=="1" set "TAG=FIX"
if "!tagChoice!"=="2" set "TAG=UPDATE"
if "!tagChoice!"=="3" set "TAG=UPLOAD"
if "!tagChoice!"=="4" set "TAG=FEAT"
if "!tagChoice!"=="5" set "TAG=DOCS"
if "!tagChoice!"=="6" set "TAG=DELETE"

if "!tagChoice!"=="7" (
    set /p "customTag=Ingresa tu etiqueta personalizada: "
    for /f "delims=" %%i in ('powershell -NoProfile -Command "'!customTag!'.ToUpper()"') do set "TAG=%%i"
)

if "!TAG!"=="" (
    echo [ERROR] Etiqueta no valida.
    pause
    exit /b 1
)

echo.
set /p "commitMsg=Ingresa el mensaje de tu commit: "

if "!commitMsg!"=="" (
    echo [ERROR] El mensaje no puede estar vacio.
    pause
    exit /b 1
)

set "FINAL_COMMIT=[!TAG!] !commitMsg!"
exit /b 0

:: ========================================================
:: OPCION 1: ANADIR CAMBIOS A DEVELOP
:: ========================================================
:OP_DEVELOP
cls
echo ========================================================
echo              ANADIR CAMBIOS A DEVELOP
echo ========================================================

call :ASEGURAR_DEVELOP
if errorlevel 1 goto ERROR_GIT

git checkout develop
if errorlevel 1 goto ERROR_GIT

call :OBTENER_MENSAJE_COMMIT
if errorlevel 1 goto MENU_PRINCIPAL

git add .
if errorlevel 1 goto ERROR_GIT

git commit -m "!FINAL_COMMIT!"
if errorlevel 1 (
    echo.
    echo [AVISO] No se pudo crear el commit.
    echo Puede que no existan cambios nuevos.
    pause
    goto MENU_PRINCIPAL
)

git push -u origin develop
if errorlevel 1 goto ERROR_GIT

echo.
echo [OK] Cambios subidos correctamente a DEVELOP.
pause
goto MENU_PRINCIPAL

:: ========================================================
:: OPCION 2: SINCRONIZAR MAIN DESDE DEVELOP
:: ========================================================
:OP_SYNC
cls
echo ========================================================
echo           SINCRONIZAR MAIN DESDE DEVELOP
echo ========================================================

call :ASEGURAR_DEVELOP
if errorlevel 1 goto ERROR_GIT

git checkout develop
if errorlevel 1 goto ERROR_GIT

:: Solo trae cambios de develop si la rama ya existe en GitHub
git ls-remote --exit-code --heads origin develop >nul 2>&1
if not errorlevel 1 (
    git pull origin develop
    if errorlevel 1 goto ERROR_GIT
)

git checkout main
if errorlevel 1 goto ERROR_GIT

git pull origin main
if errorlevel 1 goto ERROR_GIT

git merge develop --no-ff -m "chore(release): fusiona develop en main"
if errorlevel 1 (
    echo.
    echo [ERROR] Hay conflictos en la fusion.
    echo Resuelvelos antes de continuar.
    pause
    goto MENU_PRINCIPAL
)

git push origin main
if errorlevel 1 goto ERROR_GIT

git checkout develop

echo.
echo [OK] MAIN actualizado desde DEVELOP.
pause
goto MENU_PRINCIPAL

:: ========================================================
:: OPCION 3: ANADIR CAMBIOS DIRECTAMENTE A MAIN
:: ========================================================
:OP_MAIN_DIRECTO
cls
echo ========================================================
echo          ANADIR CAMBIOS DIRECTAMENTE A MAIN
echo ========================================================

git checkout main
if errorlevel 1 goto ERROR_GIT

git pull origin main
if errorlevel 1 goto ERROR_GIT

call :OBTENER_MENSAJE_COMMIT
if errorlevel 1 goto MENU_PRINCIPAL

git add .
if errorlevel 1 goto ERROR_GIT

git commit -m "!FINAL_COMMIT!"
if errorlevel 1 goto ERROR_GIT

git push -u origin main
if errorlevel 1 goto ERROR_GIT

git checkout develop

echo.
echo [OK] Cambios subidos directamente a MAIN.
pause
goto MENU_PRINCIPAL

:: ========================================================
:: OPCION 4: CORREGIR MENSAJE DEL ULTIMO COMMIT
:: ========================================================
:OP_AMEND_FIX
cls
echo ========================================================
echo       CORREGIR MENSAJE DEL ULTIMO COMMIT
echo ========================================================
echo.
echo [AVISO] Se reemplazara el ultimo commit de la rama actual.
echo.

call :OBTENER_MENSAJE_COMMIT
if errorlevel 1 goto MENU_PRINCIPAL

git add .
if errorlevel 1 goto ERROR_GIT

git commit --amend -m "!FINAL_COMMIT!"
if errorlevel 1 goto ERROR_GIT

for /f "tokens=*" %%b in ('git branch --show-current') do set "CURRENT_BRANCH=%%b"

if "!CURRENT_BRANCH!"=="" goto ERROR_GIT

git push origin "!CURRENT_BRANCH!" --force
if errorlevel 1 goto ERROR_GIT

echo.
echo [OK] Mensaje del commit actualizado.
pause
goto MENU_PRINCIPAL

:: ========================================================
:: OPCION 5: DESHACER ULTIMO COMMIT EN DEVELOP
:: ========================================================
:OP_ROLLBACK_DEV
cls
echo ========================================================
echo          DESHACER ULTIMO COMMIT EN DEVELOP
echo ========================================================
echo.
echo  [1] Soft Reset (Conserva el codigo local)
echo  [2] Hard Reset + Force Push (Borrado total)
echo  [3] Volver al menu principal
echo.
echo ========================================================
set "rbDev="
set /p "rbDev=Elige una opcion (1-3): "

if "!rbDev!"=="1" goto DEV_SOFT
if "!rbDev!"=="2" goto DEV_HARD
if "!rbDev!"=="3" goto MENU_PRINCIPAL

echo.
echo [ERROR] Opcion no valida.
pause
goto OP_ROLLBACK_DEV

:DEV_SOFT
git checkout develop
if errorlevel 1 goto ERROR_GIT

git reset --soft HEAD~1
if errorlevel 1 goto ERROR_GIT

echo.
echo [OK] Soft Reset aplicado en DEVELOP.
echo Tus archivos siguen intactos.
pause
goto MENU_PRINCIPAL

:DEV_HARD
echo.
echo [ATENCION] Esto reescribira el historial remoto de DEVELOP.
set "confirm="
set /p "confirm=Estas seguro? (S/N): "

if /i "!confirm!"=="S" goto DEV_HARD_CONFIRM
if /i "!confirm!"=="N" goto OP_ROLLBACK_DEV

echo [ERROR] Escribe S o N.
pause
goto DEV_HARD

:DEV_HARD_CONFIRM
git checkout develop
if errorlevel 1 goto ERROR_GIT

git reset --hard HEAD~1
if errorlevel 1 goto ERROR_GIT

git push origin develop --force-with-lease
if errorlevel 1 goto ERROR_GIT

echo.
echo [OK] Hard Reset aplicado en DEVELOP.
pause
goto MENU_PRINCIPAL

:: ========================================================
:: OPCION 6: DESHACER ULTIMO COMMIT EN MAIN
:: ========================================================
:OP_ROLLBACK_MAIN
cls
echo ========================================================
echo           DESHACER ULTIMO COMMIT EN MAIN
echo ========================================================
echo.
echo  [1] Soft Reset (Conserva el codigo local)
echo  [2] Hard Reset + Force Push (Borrado total)
echo  [3] Volver al menu principal
echo.
echo ========================================================
set "rbMain="
set /p "rbMain=Elige una opcion (1-3): "

if "!rbMain!"=="1" goto MAIN_SOFT
if "!rbMain!"=="2" goto MAIN_HARD
if "!rbMain!"=="3" goto MENU_PRINCIPAL

echo.
echo [ERROR] Opcion no valida.
pause
goto OP_ROLLBACK_MAIN

:MAIN_SOFT
git checkout main
if errorlevel 1 goto ERROR_GIT

git reset --soft HEAD~1
if errorlevel 1 goto ERROR_GIT

echo.
echo [OK] Soft Reset aplicado en MAIN.
echo Tus archivos siguen intactos.
pause
goto MENU_PRINCIPAL

:MAIN_HARD
echo.
echo [ATENCION] Esto reescribira el historial remoto de MAIN.
set "confirm="
set /p "confirm=Estas seguro? (S/N): "

if /i "!confirm!"=="S" goto MAIN_HARD_CONFIRM
if /i "!confirm!"=="N" goto OP_ROLLBACK_MAIN

echo [ERROR] Escribe S o N.
pause
goto MAIN_HARD

:MAIN_HARD_CONFIRM
git checkout main
if errorlevel 1 goto ERROR_GIT

git reset --hard HEAD~1
if errorlevel 1 goto ERROR_GIT

git push origin main --force-with-lease
if errorlevel 1 goto ERROR_GIT

git checkout develop
if errorlevel 1 goto ERROR_GIT

echo.
echo [OK] Hard Reset aplicado en MAIN.
pause
goto MENU_PRINCIPAL

:: ========================================================
:: OPCION 7: ESTADO E HISTORIAL
:: ========================================================
:OP_STATUS
cls
echo ========================================================
echo         ESTADO ACTUAL E HISTORIAL RAPIDO
echo ========================================================
echo.
git status
echo.
echo --------------------------------------------------------
echo ULTIMOS COMMITS (TODAS LAS RAMAS)
echo --------------------------------------------------------
git log -n 5 --oneline --graph --all
echo.
pause
goto MENU_PRINCIPAL

:: ========================================================
:: OPCION 8: AYUDA
:: ========================================================
:OP_AYUDA
cls
echo ================================================================================
echo                      GUIA RAPIDA - GESTOR GIT
echo ================================================================================
echo.
echo [1] DEVELOP:
echo     Guarda y sube tus cambios a la rama de desarrollo.
echo     Si develop no existe, la crea o la trae de GitHub automaticamente.
echo.
echo [2] SINCRONIZAR MAIN:
echo     Fusiona DEVELOP en MAIN para publicar los cambios probados.
echo.
echo [3] MAIN DIRECTO:
echo     Sube cambios directamente a la rama principal.
echo.
echo [4] AMEND:
echo     Corrige el mensaje del ultimo commit y actualiza el remoto.
echo.
echo [5] ROLLBACK DEVELOP:
echo     Permite deshacer el ultimo commit de DEVELOP.
echo.
echo [6] ROLLBACK MAIN:
echo     Permite deshacer el ultimo commit de MAIN.
echo.
echo [7] ESTADO:
echo     Muestra el estado y el historial de Git.
echo.
echo [8] AYUDA:
echo     Muestra esta pantalla.
echo.
echo [9] SALIR:
echo     Cierra el gestor.
echo.
echo ================================================================================
pause
goto MENU_PRINCIPAL

:: ========================================================
:: MANEJO DE ERRORES
:: ========================================================
:ERROR_GIT
echo.
echo ========================================================
echo [ERROR] UNA OPERACION DE GIT HA FALLADO
echo ========================================================
echo.
echo Revisa el mensaje anterior para conocer el problema.
echo No se continuara con las operaciones pendientes.
echo.
pause
goto MENU_PRINCIPAL

:: ========================================================
:: SALIR
:: ========================================================
:SALIR
cls
echo.
echo ========================================================
echo              CERRANDO GESTOR GIT
echo ========================================================
echo.
echo Hasta luego.
echo.
exit /b