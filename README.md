# Service Copas - Message Admin Panel

Admin panel ringan untuk mengelola pesan masuk dari API request.

## 🚀 Fitur

- ✅ Menerima pesan via API endpoint
- ✅ Menampilkan daftar pesan dengan tampilan modern
- ✅ Tandai pesan sebagai sudah/belum dibaca
- ✅ Hapus pesan
- ✅ Filter pesan (Semua / Belum Dibaca / Sudah Dibaca)
- ✅ Statistik pesan (Total, Belum Dibaca, Hari Ini)
- ✅ Responsive design

## 📦 Instalasi

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Konfigurasi database:**
   
   Edit file `.env` dan sesuaikan dengan konfigurasi MySQL Anda:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=service_copas
   PORT=3000
   ```

3. **Jalankan server:**
   ```bash
   npm start
   ```
   
   Atau mode development dengan auto-reload:
   ```bash
   npm run dev
   ```

4. **Buka browser:**
   ```
   http://localhost:3000
   ```

## 📨 API Endpoints

### Submit Pesan Baru
```http
POST /api/messages
Content-Type: application/json

{
  "name": "Nama",
  "email": "email@gmail.com",
  "company": "Perusahaan",
  "message": "Saya mau bikin web"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Message submitted successfully",
  "id": 1
}
```

### Get Semua Pesan
```http
GET /api/messages
```

### Get Pesan by ID
```http
GET /api/messages/:id
```

### Update Status Baca
```http
PATCH /api/messages/:id/read
Content-Type: application/json

{
  "is_read": true
}
```

### Hapus Pesan
```http
DELETE /api/messages/:id
```

### Get Statistik
```http
GET /api/stats
```

## 🧪 Test API

Contoh menggunakan curl:

```bash
# Kirim pesan baru
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","company":"PT ABC","message":"Saya tertarik dengan layanan Anda"}'

# Get semua pesan
curl http://localhost:3000/api/messages

# Tandai sudah dibaca
curl -X PATCH http://localhost:3000/api/messages/1/read \
  -H "Content-Type: application/json" \
  -d '{"is_read":true}'
```

## 🛠️ Tech Stack

- **Backend:** Express.js
- **Database:** MySQL
- **Frontend:** Vanilla HTML/CSS/JS + Tailwind CSS (CDN)

## 📁 Struktur Folder

```
service_copas/
├── server.js          # Server Express
├── database.js        # Koneksi & setup database
├── package.json       # Dependencies
├── .env               # Environment variables
├── .env.example       # Template env
├── README.md          # Dokumentasi
└── public/
    └── index.html     # Admin panel UI
```
