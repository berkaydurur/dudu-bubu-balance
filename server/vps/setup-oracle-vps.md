# Oracle Cloud Free VPS Kurulum Rehberi (Ubuntu 24.04)

Bu kurulum, 1 GB RAM'li ücretsiz Oracle `VM.Standard.E2.1.Micro` (veya ARM `A1.Flex`) sunucusunda toplam **~85–110 MB RAM** tüketimiyle çalışacak şekilde optimize edilmiştir.

## 1. PostgreSQL 16 Kurulumu ve Düşük Bellek Ayarı
```bash
sudo apt update && sudo apt install -y postgresql-16
sudo cp server/vps/postgresql-lowmem.conf /etc/postgresql/16/main/conf.d/99-lowmem.conf
sudo systemctl restart postgresql
```

Veritabanı ve kullanıcı oluşturma:
```bash
sudo -u postgres psql -c "CREATE USER dudububu WITH PASSWORD 'GUCLU_SIFRE_YAZ';"
sudo -u postgres psql -c "CREATE DATABASE dudu_bubu_balance OWNER dudububu;"
```

## 2. Node.js API Servisini Başlatma
```bash
cd /opt/dudu-bubu-server
npm install --omit=dev
```

`/etc/systemd/system/dudu-bubu-api.service` dosyası oluşturun:
```ini
[Unit]
Description=Dudu & Bubu Balance API
After=network.target postgresql.service

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/dudu-bubu-server
Environment=PORT=3001
Environment=DATABASE_URL=postgresql://dudububu:GUCLU_SIFRE_YAZ@127.0.0.1:5432/dudu_bubu_balance
ExecStart=/usr/bin/node --max-old-space-size=64 src/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

Servisi aktif edin:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now dudu-bubu-api
```

## 3. Caddy ile Otomatik HTTPS (Ücretsiz SSL)
```bash
sudo apt install -y caddy
```

`/etc/caddy/Caddyfile`:
```caddy
api.sizin-domain.com {
    reverse_proxy 127.0.0.1:3001
}
```
```bash
sudo systemctl reload caddy
```

> **Not:** Oracle Cloud Console'dan Security List / NSG üzerinden yalnızca `80` ve `443` portlarını açın. PostgreSQL'in `5432` portunu **asla** internete açmayın.
