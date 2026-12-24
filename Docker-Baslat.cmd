@echo off
setlocal
cd /d "%~dp0"
if not exist "sunucu\.env" (
  echo Once README.md adimlariyla sunucu\.env dosyasini olustur.
  goto hata
)
docker compose version
if errorlevel 1 (
  echo Docker Desktop kurulumu gerekli. Kurulumdan sonra yeni bir terminal ac.
  goto hata
)
docker info --format "{{.ServerVersion}}"
if errorlevel 1 (
  echo Docker Desktop'i ac ve motor hazir oldugunda tekrar dene.
  goto hata
)
docker compose config --quiet
if errorlevel 1 goto hata
docker compose up --build --wait
if errorlevel 1 goto hata
docker compose ps
curl.exe -fsS --retry 5 --retry-connrefused --retry-delay 2 "http://127.0.0.1:8080/api/kitaplar?boyut=1" -o NUL
if errorlevel 1 goto hata
echo Kampus Kutuphanesi hazir. http://127.0.0.1:8080
echo Durdurmak icin proje klasorunde docker compose down calistir.
pause
exit /b 0
:hata
echo Baslatma tamamlanamadi. Yukaridaki hata mesajini kontrol et.
pause
exit /b 1
