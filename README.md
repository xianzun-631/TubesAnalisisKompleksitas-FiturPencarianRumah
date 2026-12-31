# Fitur Pencarian Rumah — Perbandingan Linear Search vs Binary Search

Tugas Besar Mata Kuliah **Analisis Kompleksitas Algoritma**

- **Nama:** Ryan Adika Wicaksana
- **NIM:** 1201230016
- **Dataset:** [House Pricing Dataset (King County) — Kaggle](https://www.google.com/search?q=https%3A%2F%2Fwww.kaggle.com%2Fdatasets%2Falyelbadry%2Fhouse-pricing-dataset)

# 1. User Story & Studi Kasus

Sebagai agen properti digital, saya ingin mencari rumah berdasarkan `id` dari 21.613 properti, sehingga saya bisa cepat menemukan detail properti saat ada pertanyaan klien.

Di proyek ini saya membuat web sederhana untuk mencari data rumah berdasarkan `id` dari dataset King County. Kolom utama yang dipakai adalah `id` , ditambah beberapa informasi pendukung seperti `yr_built`, `bathrooms`, `bedrooms`, `sqft_living`, dan `price`.

### Kenapa Dua Algoritma Ini Cocok untuk Kasus Ini?
- **Linear Search (Iteratif)** relevan ketika data propertimasih sedikit atau daftar rumahnya sering berubah-ubah tanpa sempat diurutkan ulang. Tinggal telusuri dari awal sampai akhir, tanpa biaya persiapan di depan.
- **Binary Search (Rekursif)** lebih pas ketika katalog properti sudah besar (21.613+ listing) dan agen sering melakukan pencarian berulang kali berdasarkan `id`. Karena `id` berbentuk angka dan mudah di urutkan, pencarian bisa memangkas ruang cari menjadi setengah di setiap langkah rekursi.



# 2. Arsitektur & Penerapan Strategy Pattern

Kedua algoritma diakses melalui satu kontrak/interface yang sama (`SearchStrategy`) sehingga strategi pencarian dapat ditukar lewat dropdown UI tanpa mengubah kode pemanggil (`SearchContext`):

- `SearchStrategy` — kelas dasar yang menjadi kontrak umum lewat method `search(data, targetId)`.
- `LinearSearchStrategy` — versi iteratif ($O(n)$),mengecek data satu per satu dari indeks awal.
- `BinarySearchStrategy` — versi rekursif ($O(\log n)$) bekerja pada data yang sudah diurutkan menaik berdasarkan `id` menggunakan **Merge Sort buatan sendiri** ($O(n \log n)$).
- `SearchContext` — penghubung yang mengatur pergantian strategi (`setStrategy`) dan eksekusi pencarian (`execute`).

```text
Fitur Pencarian Rumah/
├── Data/
│   └── house_prices.csv   # Dataset King County
├── images/                # Screenshot aplikasi & grafik
├── index.html             # Struktur halaman web
├── style.css              # Tampilan web
├── app.js                 # Strategy Pattern, algoritma manual, benchmark, & grafik Canvas
└── README.md              # Laporan tugas besar
```




# 3. Analisis Kompleksitas Teoritis

| Algoritma | Pendekatan | Best Case | Average Case | Worst Case | Kompleksitas Ruang | Syarat Data |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Linear Search** | Iteratif | $O(1)$ | $O(n)$ | $O(n)$ | $O(1)$ | Bebas (tidak perlu urut) |
| **Binary Search** | Rekursif | $O(1)$ | $O(\log n)$ | $O(\log n)$ | $O(\log n)$ *(call stack)* | Wajib terurut |
| **Merge Sort** *(pra-proses)* | Rekursif | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ | - |

### Relasi Rekurens Binary Search
Setiap kali fungsi rekursif memanggil dirinya sendiri, ruang pencarian dipotong setengah dengan satu kali perbandingan:

$$T(n) = T\!\left(\frac{n}{2}\right) + 1, \quad T(1) = 1$$

Dengan substitusi $n = 2^k$, diperoleh $T(n) = \log_2 n + 1 \in O(\log n)$.



# 4. Metodologi & Skenario Pengujian

- **Data uji:** Diambil langsung lewat sampling dari file `house_prices.csv`.
- **Ukuran data ($n$):** Diuji di 8 ukuran berbeda — `100, 250, 500, 750, 1000, 5000, 10000, 20000`.
- **Pengukuran waktu:** Hanya pada eksekusi algoritma pencarian menggunakan `performance.now()`. Karena Binary Search selesai terlalu cepat untuk diukur sekali jalan, setiap skenario diulang 1.000 kali lalu dirata-ratakan.
- **Tiga skenario uji:**
  - **Best Case:** target ada di indeks `0` untuk Linear Search (1 langkah), dan tepat di tengah array terurut      `⌊(n-1)/2⌋` untuk Binary Search (1 langkah).
  - **Average Case:** target berada di indeks tengah data asal (`⌊n/2⌋`).
  - **Worst Case:** target sengaja dibuat tidak ada (`id = -1`), sehingga Linear Search harus mengecek seluruh $n$ baris dan Binary Search turun sampai kedalaman penuh $\approx \log_2 n + 1$.



# 5. Hasil Pengujian & Grafik

*Jalankan tombol **Jalankan Benchmark** di aplikasi web, klik **Salin Tabel (Format Markdown README)** lalu tempel di bawah ini. Simpan juga keempat grafik PNG ke folder `images/`.*

### Tabel Hasil Benchmark

| Ukuran Data (n) | Linear Best (ms / langkah) | Binary Best (ms / langkah) | Linear Avg (ms / langkah) | Binary Avg (ms / langkah) | Linear Worst (ms / langkah) | Binary Worst (ms / langkah) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 100 | 0.000200 / 1 | 0.000400 / 1 | 0.000400 / 51 | 0.000800 / 5 | 0.000900 / 100 | 0.000600 / 6 |
| 250 | 0.000000 / 1 | 0.000000 / 1 | 0.000500 / 126 | 0.000200 / 8 | 0.000800 / 250 | 0.000200 / 7 |
| 500 | 0.000000 / 1 | 0.000000 / 1 | 0.000800 / 251 | 0.000100 / 9 | 0.001400 / 500 | 0.000100 / 8 |
| 750 | 0.000000 / 1 | 0.000000 / 1 | 0.001200 / 376 | 0.000000 / 8 | 0.002200 / 750 | 0.000100 / 9 |
| 1000 | 0.000100 / 1 | 0.000000 / 1 | 0.001400 / 501 | 0.000200 / 9 | 0.002800 / 1000 | 0.000100 / 9 |
| 5000 | 0.000000 / 1 | 0.000100 / 1 | 0.007600 / 2501 | 0.000200 / 13 | 0.017700 / 5000 | 0.000100 / 12 |
| 10000 | 0.000000 / 1 | 0.000000 / 1 | 0.016100 / 5001 | 0.000000 / 12 | 0.031900 / 10000 | 0.000300 / 13 |
| 20000 | 0.000100 / 1 | 0.000000 / 1 | 0.031900 / 10001 | 0.000200 / 15 | 0.063200 / 20000 | 0.000100 / 14 |


### Biaya Pengurutan Awal (Merge Sort)
- Total baris dataset: **21.613** rumah
- Waktu Merge Sort awal: **12.300** ms
- Jumlah perbandingan Merge Sort: **284.424** perbandingan

### Grafik Perbandingan

<h4>1. Best Case — Waktu Eksekusi (ms)</h4>
<p><img src="images/chart-best.png" alt="Best Case" width="600"></p>

<h4>2. Average Case — Waktu Eksekusi (ms)</h4>
<p><img src="images/chart-avg.png" alt="Average Case" width="600"></p>

<h4>3. Worst Case — Waktu Eksekusi (ms)</h4>
<p><img src="images/chart-worst.png" alt="Worst Case Running Time" width="600"></p>

<h4>4. Worst Case — Jumlah Perbandingan (Langkah)</h4>
<p><img src="images/chart-steps.png" alt="Worst Case Jumlah Langkah" width="600"></p>


# 6. Analisis Perbandingan (Teori vs Empiris)

- **Best Case:** Keduanya sama-sama selesai dalam **1 langkah** ($O(1)$), jadi grafiknya cenderung datar meskipun ukuran data diperbesar.
- **Average & Worst Case:** Pada Linear Search, waktu dan jumlah langkah naik lurus mengikuti ukuran data ( $O(n)$). Sebaliknya, **Binary Search** kenaikannya sangat tipis ($O(\log n)$) — pada $n = 20.000$, Binary Search cukup butuh sekitar 15 langkah, sementara Linear Search harus memeriksa 20.000 baris.
- **Catatan fluktuasi kecil:** Untuk data kecil ($n \le 1000$), angkanya kadang sedikit naik-turun di level mikrodetik karena aktivitas background browser dan prosesor. Tapi kalau dilihat tren besarnya, hasil percobaan sudah sesuai dengan teori.



# 7. Kesimpulan & Rekomendasi (Mini ADR)

Untuk aplikasi listing rumah dengan 21.613 data dan fitur pencarian berbasis `id`, ada perbedaan biaya di awal yang perlu dihitung:

- **Linear Search:** Tidak perlu sorting di awal (biaya persiapan $0$), tapi setiap pencarian butuh $O(n)$. untuk $k$ pencarian, total biayanya $k \cdot O(n)$.
- **Binary Search:** Perlu sorting Merge Sort di awal sebesar $O(n \log n)$, namun setiap pencarian setelahnya hanya $O(\log n)$. Total untuk $k$ pencarian menjadi $O(n \log n) + k \cdot O(\log n)$.

**Keputusan:**
1. **Gunakan Linear Search** kalau datanya masih kecil (misalnya di bawah 500 baris), isinya sangat sering berubah tanpa mekanisme penyimpanan terurut, atau pencarian cuma sesekali dilakukan. Dalam situasi itu, mengurutkan data dulu justru membuang waktu.
2. **Gunakan Binary Search** kalau datanya sudah besar (seperti 21.613 properti di dataset ini) dan sering dicari berkali-kali sementara pembaruan data tidak terjadi tiap detik. Cukup urutkan sekali di awal (atau saat update data berkala), dan setelah beberapa kali pencarian, penghematan waktunya jauh melampaui biaya sorting awalnya.
