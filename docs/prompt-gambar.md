# Prompt gambar untuk SocialLens

Daftar gambar yang dibutuhkan dasbor, beserta prompt untuk dibuat dengan Codex (pembuat gambar). Prompt ditulis dalam bahasa Inggris karena model gambar lebih patuh pada bahasa Inggris; catatan untuk Anda dalam bahasa Indonesia.

Setelah gambar jadi, taruh di folder yang disebut di tiap bagian (`public/gambar/...`) dengan nama berkas persis seperti tertulis, lalu beri tahu saya. Saya yang memasang ke halaman, mengecilkan ukurannya, dan menambah bayangan lewat CSS.

## Ringkasan

| # | Gambar | Jumlah | Prioritas | Dipakai di |
|---|---|---|---|---|
| 1 | Maskot robot, 4 ekspresi | 4 PNG transparan | Tinggi | Tombol robot melayang, panel obrolan, Tanya data |
| 2 | Ilustrasi panel login | 1 PNG transparan | Tinggi | Panel gelap di halaman Masuk |
| 3 | Ilustrasi keadaan kosong | 4 PNG transparan | Sedang | Kartu "Belum ada data", pencarian kosong, refresh, galat |
| 4 | Objek hiasan hero Beranda | 1 PNG transparan | Opsional | Pojok kanan kartu hero Beranda |
| 5 | Logo dalam format SVG | 1 SVG | Tinggi (bukan AI) | Favicon, ikon aplikasi, logo tajam di layar retina |

Yang **tidak** perlu dibuat:
- Logo platform (Instagram, TikTok, Facebook, X, YouTube). Logo merek jangan dibuat dengan AI karena hasilnya tidak akurat dan melanggar pedoman merek. Dasbor tetap memakai titik warna.
- Foto, tekstur latar, dan pola. Gradasi dan kisi sudah dibuat dengan CSS dan lebih ringan.

## Gaya bersama (tempel di awal setiap prompt)

```
Style: soft 3D render, matte clay material with a few frosted-glass accents,
rounded friendly shapes, clean studio lighting from the top-left, subtle ambient
occlusion, no harsh specular highlights. Color palette strictly limited to:
burnt orange #E85002, deep orange #CC4400, warm near-black #171412,
warm off-white #F6F4F2, warm grey #A39B94, and a small accent of teal blue #0A6A94.
No text, no letters, no numbers, no logos, no watermark, no brand icons.
Transparent background (PNG with alpha), subject centered with generous padding,
no ground plane, no cast shadow, no background color, clean anti-aliased edges.
```

Catatan teknis untuk Codex:
- Minta latar transparan (`background: transparent`, format PNG). Bila latar transparan tidak tersedia, pakai latar putih polos `#FFFFFF` tanpa bayangan; nanti saya buang latarnya.
- Buat semua gambar dalam satu sesi dan pakai gambar robot pertama sebagai acuan untuk ekspresi lain, supaya bentuk robot konsisten.

---

## 1. Maskot robot "Lensa" (4 ekspresi)

Menggantikan SVG placeholder di tombol robot kanan bawah. Ukurannya harus tetap terbaca saat diperkecil sampai 48 px, jadi siluetnya harus sederhana dan matanya besar.

- Ukuran: 1024 × 1024 px, PNG transparan
- Folder: `public/gambar/robot/`
- Badan robot dibuat sama persis di keempat gambar; yang berubah hanya ekspresi dan pose tangan.

**Prompt dasar (robot-diam.png):**

```
[GAYA BERSAMA]
A cute, compact assistant robot mascot for a social media analytics dashboard.
Head-and-shoulders bust only, front view with a slight 3/4 turn to the left.
The head is a rounded square (squircle) in matte warm near-black #171412 with a
soft burnt-orange #E85002 rim. The face is a dark glossy visor screen showing two
large, friendly glowing orange oval eyes. A single short antenna on top ending in a
small glowing orange sphere. On the chest, a round frosted-glass camera lens
element (like a magnifying lens) with a subtle teal #0A6A94 reflection, symbolising
"lens" and analysis. Small rounded ear discs in warm grey. Calm, helpful, neutral
expression. Simple bold silhouette that stays readable when scaled down to 48 pixels.
```

**robot-pikir.png** (dipakai saat AI sedang menghitung):

```
[GAYA BERSAMA]
Same robot mascot as the reference image, identical head, colors and proportions.
Thinking expression: eyes shaped as two gentle curved arcs looking up and to the
right, one small rounded hand raised touching the side of its head, three tiny
glowing orange dots floating above the antenna like a loading indicator.
```

**robot-berhasil.png** (jawaban berhasil, refresh selesai):

```
[GAYA BERSAMA]
Same robot mascot as the reference image, identical head, colors and proportions.
Happy expression: eyes shaped as upward smiling arcs, one rounded hand giving a
thumbs-up, the antenna sphere glowing brighter, a few tiny orange sparkle shapes
around the head.
```

**robot-bingung.png** (galat, AI belum aktif):

```
[GAYA BERSAMA]
Same robot mascot as the reference image, identical head, colors and proportions.
Confused but still friendly expression: one eye slightly smaller than the other,
head tilted a little, the antenna bent slightly to one side with its sphere dimmed
to warm grey, a small floating question-mark-shaped swirl made of a simple curved
line (not a letter or typography).
```

---

## 2. Ilustrasi panel login

Menggantikan grafik mini CSS di bagian bawah panel gelap halaman Masuk. Latar panelnya gelap (#171412 dengan gradasi oranye dan biru), jadi objek harus tetap kontras di atas warna gelap.

- Ukuran: 1600 × 1200 px, PNG transparan
- Folder: `public/gambar/masuk/`
- Nama berkas: `ilustrasi-masuk.png`

```
[GAYA BERSAMA]
An isometric-leaning floating composition of three frosted-glass dashboard cards
hovering at different depths, slightly rotated, designed to sit on a very dark
warm background. Card 1 (largest, front): a rounded bar chart with orange gradient
bars rising left to right. Card 2 (back left): a donut chart in orange, teal and
warm grey segments. Card 3 (back right): a small 6 by 4 grid heatmap of rounded
squares in varying orange intensities. In front of the cards, a large glossy
magnifying lens with a burnt-orange ring floats diagonally, slightly enlarging the
bar chart behind it. A few small glowing orange particles and tiny rounded profile
avatar discs (abstract, faceless circles) orbit around. Glass edges catch a soft
orange rim light so they stay visible on dark backgrounds. No text, no numbers,
no social media logos.
```

---

## 3. Ilustrasi keadaan kosong (4 gambar)

Dipakai di kartu yang belum punya isi, misalnya "Belum ada pemakaian", "Tidak ada kejadian yang cocok", "Belum pernah refresh". Ditampilkan kecil (sekitar 160–200 px), di atas latar terang. Memakai robot yang sama agar seragam.

- Ukuran: 800 × 600 px, PNG transparan
- Folder: `public/gambar/kosong/`

**belum-ada-data.png**

```
[GAYA BERSAMA]
Same robot mascot as the reference image, small full-body version sitting beside
an open empty cardboard-style box made of warm off-white clay. The robot peeks into
the box with a curious expression. Two or three faint dashed outline cards float
above the box, representing data that has not arrived yet. Designed for a light
background.
```

**tidak-ditemukan.png**

```
[GAYA BERSAMA]
Same robot mascot as the reference image, small full-body version holding a large
magnifying lens with a burnt-orange ring, looking through it at an empty spot on
the ground. A few faint scattered rounded squares in warm grey around it. Mildly
puzzled but friendly expression. Designed for a light background.
```

**refresh-berhasil.png**

```
[GAYA BERSAMA]
Same robot mascot as the reference image, small full-body version standing next to
a stack of three neat frosted-glass cards, one hand giving a thumbs-up. A circular
refresh arrow made of glowing orange ribbon loops around the stack. A soft green
#3F9150 check-mark badge (a simple rounded tick shape) floats near the top card.
Designed for a light background.
```

**galat-koneksi.png**

```
[GAYA BERSAMA]
Same robot mascot as the reference image, small full-body version holding two ends
of an unplugged cable, each plug with a small orange glow, looking at them with a
confused expression. A tiny warm grey cloud shape floats above. Calm, not alarming.
Designed for a light background.
```

---

## 4. Objek hiasan hero Beranda (opsional)

Objek abstrak yang ditempel samar di pojok kanan kartu hero Beranda (yang bergradasi), dengan opasitas rendah. Bukan inti; boleh dilewati.

- Ukuran: 1200 × 1200 px, PNG transparan
- Folder: `public/gambar/hiasan/`
- Nama berkas: `lensa-abstrak.png`

```
[GAYA BERSAMA]
An abstract sculptural object: a thick frosted-glass ring (like a camera lens
barrel) tilted at 30 degrees, with a smaller glossy burnt-orange sphere resting
inside its opening and two thin orbiting arcs in teal and warm grey. Minimal,
elegant, lots of empty space around it, soft orange internal glow refracted
through the glass.
```

---

## 5. Logo SVG (bukan dari AI)

Logo saat ini hanya PNG berukuran 340 × 76 px, sehingga agak buram di layar retina. Logo itu juga tidak bisa dipotong menjadi favicon dan ikon aplikasi yang tajam. Bila ada berkas aslinya dari desainer atau berkas sumber, kirimkan versi SVG:

- `public/logo-sociallens.svg`: logo lengkap (simbol + tulisan)
- `public/logo-simbol.svg`: simbolnya saja, tanpa tulisan

Jangan buat ulang logo dengan AI, karena bentuknya akan bergeser dari logo resmi. Bila SVG tidak ada, PNG simbol saja berukuran 1024 × 1024 dengan latar transparan juga bisa dipakai.

---

## Daftar periksa sebelum dikirim

- [ ] Latar benar-benar transparan (bukan kotak-kotak abu yang tercetak di gambar)
- [ ] Tidak ada huruf, angka, atau logo di dalam gambar
- [ ] Robot sama bentuk dan warnanya di semua gambar
- [ ] Nama berkas dan folder sesuai daftar di atas
