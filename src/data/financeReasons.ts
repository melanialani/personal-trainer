/*
 * "Why we suggest this" (every Finance page): the basis for each default and suggestion in the Finance module, so the
 * user can judge it instead of taking it on trust. Content in Indonesian (by request). General education, not a
 * recommendation. Figures are rough and dated (Dec 2026); their sources are the headers of data/financeGuides.ts,
 * data/investing.ts and data/investApps.ts, and each reason names its basis. Where a choice is the app's own judgment
 * (not an official rule), the text says so.
 */

export type ReasonPage = 'simulator' | 'emergency' | 'investPlan' | 'holdings' | 'history' | 'instruments' | 'apps' | 'start' | 'gold' | 'guide';

export interface Reason {
  /** What is suggested. */
  claim: string;
  /** Why: the data, rule or judgment behind it. */
  basis: string;
}

export interface PageReasons {
  reasons: Reason[];
  /** Where the figures come from (short). */
  sources: string;
}

export const FINANCE_REASONS: Record<ReasonPage, PageReasons> = {
  simulator: {
    reasons: [
      {
        claim: 'Menabung 20% dari penghasilan',
        basis: 'Dari aturan praktis 50/30/20 (50% kebutuhan, 30% keinginan, 20% tabungan & cicilan) yang umum dipakai perencana keuangan dan materi OJK Sikapi Uangmu. Titik awal, bukan kewajiban — ubah sesuai kondisi.',
      },
      {
        claim: 'Hasil 4,5% per tahun',
        basis: 'Perkiraan kasar reksa dana pasar uang (preset "Money market fund"). Halaman Invest memakai angka lebih hati-hati (3,75% di skenario dasar) setelah memperhitungkan bunga Des 2026. Deposito ± 3%, tabungan biasa ± 0,5%.',
      },
      {
        claim: 'Inflasi 3% dan kenaikan gaji 5%',
        basis: 'Inflasi: target BI 2,5% ± 1%, rata-rata 2016–2026 ± 2,9% (BPS). Kenaikan gaji 5% adalah asumsi app (bukan data resmi); isi angka yang sesuai pekerjaanmu.',
      },
      {
        claim: 'Melihat angka "nilai hari ini"',
        basis: 'Rp100 juta 10 tahun lagi tidak sama dengan Rp100 juta sekarang. Angka setelah inflasi menunjukkan daya beli sebenarnya, supaya target tidak terlihat lebih besar dari kenyataan.',
      },
    ],
    sources: 'BI (target inflasi), BPS (inflasi), OJK Sikapi Uangmu (50/30/20).',
  },
  emergency: {
    reasons: [
      {
        claim: '3, 6, atau 12 bulan pengeluaran',
        basis: 'Aturan praktis perencanaan keuangan (rentang umum 3–12 bulan). App memilih: dua penghasilan tetap tanpa tanggungan → 3 bulan; satu penghasilan atau ada tanggungan → 6 bulan; penghasilan tidak tetap → 12 bulan. Makin besar risiko kehilangan penghasilan, makin lama cadangan harus bertahan.',
      },
      {
        claim: 'Dibagi: tunai ± 2 minggu, tabungan ± 1 bulan, sisanya pasar uang / deposito',
        basis: 'Tunai untuk saat ATM/listrik mati; tabungan bank bisa diambil hari itu juga dan dijamin LPS (sampai Rp2 miliar per bank); sisanya di reksa dana pasar uang / deposito karena hasilnya lebih tinggi dan cair 1–2 hari kerja.',
      },
      {
        claim: 'Bukan di saham, kripto, atau emas',
        basis: 'Dana darurat harus utuh saat dibutuhkan. Saham bisa turun 40% dalam setahun (IHSG 2026), dan emas Antam punya selisih beli–jual kembali ± 11% (Des 2026), jadi menjual cepat hampir pasti rugi.',
      },
      {
        claim: 'Dana darurat dulu, baru investasi',
        basis: 'Tanpa cadangan, kebutuhan mendadak memaksa menjual investasi di saat harga sedang jatuh — kerugian yang sebenarnya bisa dihindari.',
      },
    ],
    sources: 'LPS (penjaminan), BEI (IHSG), Logam Mulia (harga Antam), aturan praktis OJK Sikapi Uangmu.',
  },
  investPlan: {
    reasons: [
      {
        claim: 'Persentase tiap profil (konservatif / moderat / agresif)',
        basis: 'Racikan app sendiri, mengikuti prinsip umum: makin lama uangnya tidak dipakai, makin besar porsi saham, karena saham butuh waktu untuk pulih dari tahun buruk. Konservatif (≥ 2 tahun) berat di SBN & pasar uang; agresif (≥ 10 tahun) berat di reksa dana indeks. Bukan rumus resmi.',
      },
      {
        claim: 'SBN ritel jadi porsi terbesar profil konservatif (50%)',
        basis: 'Pokok dan kupon dijamin negara (UU 24/2002, UU 19/2008), kupon dikunci saat beli — seri 2026: 5,45–7,05% per tahun, kena pajak 10%. Deposito: bunga LPS 4,25% dan pajak 20%. Untuk mantan penabung deposito, SBN adalah langkah naik dengan risiko paling mirip.',
      },
      {
        claim: 'Reksa dana indeks, bukan saham pilihan',
        basis: 'Satu reksa dana indeks berisi puluhan saham, jadi satu perusahaan bangkrut tidak menghabiskan uangmu, dan tidak perlu memilih saham sendiri. Saham satuan hanya porsi kecil di profil moderat/agresif.',
      },
      {
        claim: 'Emas 10–15%',
        basis: 'Penyeimbang saat rupiah melemah (Rp13.436 → ± Rp18.400 per USD, 2016–2026) dan saat saham jatuh. Tidak lebih besar karena emas tidak menghasilkan bunga/dividen dan bisa turun ± 20% dari rekornya (Antam Jan → Des 2026).',
      },
      {
        claim: 'Masuk bertahap untuk emas, reksa dana indeks, dan saham',
        basis: 'Tidak ada yang bisa menebak harga terendah. Mencicil 6–12 bulan meratakan harga beli (dollar-cost averaging). Pasar uang dibeli sekaligus karena harganya hampir tidak turun; SBN menunggu masa penawaran.',
      },
      {
        claim: 'Tiga skenario hasil',
        basis: 'Perkiraan app sendiri (bukan janji), disusun dari hasil 10 tahun terakhir dan kondisi Des 2026. Lihat tab "Past 10 years" dan panduan "Prediksi 10 tahun ke depan" untuk dasarnya.',
      },
    ],
    sources: 'Kemenkeu DJPPR (SBN 2026), LPS, BI (kurs), BEI, Logam Mulia; skenario = perkiraan app.',
  },
  holdings: {
    reasons: [
      {
        claim: 'Mencatat yang sudah dibeli',
        basis: 'Rencana baru berguna kalau dibandingkan dengan kenyataan: berapa yang sudah masuk, berapa yang masih harus dibeli, dan porsi mana yang melenceng. App tidak terhubung ke aplikasi investasi, jadi nilai sekarang diisi sendiri dari aplikasi masing-masing.',
      },
      {
        claim: 'Cek setahun sekali; seimbangkan kalau porsi melenceng > 5 poin',
        basis: 'Aturan praktis rebalancing. Cek terlalu sering memancing keputusan emosional; batas 5 poin mencegah jual-beli kecil yang hanya menambah biaya.',
      },
      {
        claim: 'Seimbangkan dengan uang baru dulu, baru menjual',
        basis: 'Menambah dana ke porsi yang kurang tidak kena biaya jual atau pajak, dan otomatis membeli yang sedang murah.',
      },
      {
        claim: 'Emas dari halaman Gold ikut dihitung',
        basis: 'Supaya total tidak dobel: emas yang dicatat di halaman Gold sudah masuk porsi emas. Jangan catat pembelian yang sama dua kali.',
      },
    ],
    sources: 'Aturan praktis perencanaan keuangan; nilai diisi sendiri.',
  },
  history: {
    reasons: [
      {
        claim: 'Melihat 10 tahun ke belakang',
        basis: 'Periode 2016–2026 berisi satu siklus lengkap: pandemi 2020, inflasi tinggi 2022, rekor IHSG 2025 lalu jatuh 2026. Satu periode panjang lebih jujur daripada satu tahun bagus.',
      },
      {
        claim: 'Deposito sebagai perkiraan (BI Rate − 1 poin, dipotong pajak 20%)',
        basis: 'Tidak ada seri resmi bunga deposito ritel yang konsisten 10 tahun, jadi app memperkirakan dari BI Rate. Ditandai "estimate".',
      },
      {
        claim: 'Angka akhir tahun',
        basis: 'Satu titik per tahun dari sumber resmi (BPS, BI, BEI, Logam Mulia) supaya semua instrumen dibandingkan di tanggal yang sama.',
      },
    ],
    sources: 'BPS, BI, BEI, Logam Mulia / berita harga Antam (lihat panduan di bawah).',
  },
  instruments: {
    reasons: [
      {
        claim: 'Urutan risiko 1–5',
        basis: 'Dari perkiraan penurunan di tahun buruk yang dipakai app, berdasarkan sejarah: pasar uang hampir 0, SBN ± 5%, emas ± 25%, reksa dana indeks ± 40%, saham satuan ± 50%.',
      },
      {
        claim: 'Kripto, saham AS, dan P2P lending tidak masuk rencana',
        basis: 'Naik-turunnya jauh lebih liar atau risikonya sulit dinilai pemula (gagal bayar, kurs, platform). Bukan dilarang — hanya bukan tempat untuk dana inti 10 tahun.',
      },
    ],
    sources: 'Data harga BEI, Logam Mulia, Infovesta (indeks reksa dana); OJK (peringatan investasi).',
  },
  apps: {
    reasons: [
      {
        claim: 'Kriteria memilih aplikasi',
        basis: '1) Izin OJK (wajib; cek di ojk.go.id). 2) Menjual produk yang kamu butuhkan. 3) Biaya. 4) Kemudahan. 5) Rekam jejak gangguan / keluhan. Uangmu tidak disimpan aplikasi: reksa dana di bank kustodian, saham di KSEI atas namamu.',
      },
      {
        claim: 'Bibit untuk yang baru pertama kali',
        basis: 'Robo-advisor (kuis profil → portofolio otomatis), "Nabung Rutin" auto-debit, dan bayar gratis dari Bank Jago. Cocok kalau belum mau memilih produk sendiri.',
      },
      {
        claim: 'Bareksa kalau ingin memilih sendiri atau sudah punya akun',
        basis: 'Lebih banyak reksa dana (200+), SBN, dan emas dari 3 mitra (pilih Pegadaian bila ragu) dalam satu aplikasi. Kalau sudah punya akun Bareksa, pakai saja — tidak perlu buka Bibit.',
      },
      {
        claim: 'Bedanya kecil',
        basis: 'Keduanya agen penjual reksa dana (APERD) berizin OJK, biaya beli/jual reksa dana umumnya 0%, dan reksa dana yang sama memberi hasil yang sama di aplikasi mana pun. Yang membedakan hanya kenyamanan dan pilihan produk.',
      },
      {
        claim: 'Saham: Stockbit, Ajaib, atau IPOT; emas: Tring!',
        basis: 'Saham butuh sekuritas (perusahaan efek) dengan RDN — pilih yang biayanya jelas dan jarang gangguan; kalau sudah punya Ajaib, RDN-nya bisa dipakai. Tring! (Pegadaian) diawasi OJK sebagai bank emas dan bisa dicetak.',
      },
    ],
    sources: 'OJK (izin), situs resmi tiap aplikasi dan berita Kontan / Bisnis / CNBC (lihat kartu aplikasi, dicek 16 Des 2026).',
  },
  start: {
    reasons: [
      {
        claim: 'Urutan: dana darurat → pasar uang → SBN → reksa dana indeks → saham',
        basis: 'Dari risiko terendah ke tertinggi. Tiap langkah melatih satu hal baru (aplikasi, naik-turun harga, kesabaran) sebelum ke yang lebih berisiko.',
      },
      {
        claim: 'Cek di AKSes KSEI',
        basis: 'KSEI (lembaga penyimpan efek) mencatat reksa dana, SBN, dan saham atas namamu. Mengecek sendiri memastikan aset benar-benar tercatat, apa pun aplikasinya.',
      },
      {
        claim: 'Pakai akun yang sudah ada',
        basis: 'Akun Bareksa / Ajaib yang sudah terverifikasi (SID sudah ada) bisa langsung dipakai. Akun baru tidak membuat hasil lebih tinggi.',
      },
    ],
    sources: 'KSEI (akses.ksei.co.id), OJK, Kemenkeu DJPPR.',
  },
  gold: {
    reasons: [
      {
        claim: 'Nilai dihitung dengan harga buyback',
        basis: 'Buyback = harga yang benar-benar kamu terima saat menjual. Memakai harga jual toko membuat untung terlihat lebih besar dari kenyataan (selisih Antam ± 11%, Des 2026).',
      },
      {
        claim: 'Porsi emas 5–20% dari investasi',
        basis: 'Emas penyeimbang saat rupiah dan saham jatuh, tapi tidak menghasilkan bunga/dividen dan bisa turun ± 20% dari puncak (Antam Jan → Des 2026).',
      },
      {
        claim: 'Cicil digital, cetak saat ± 5–10 gram',
        basis: 'Biaya cetak per gram lebih ringan untuk keping besar, dan cicilan meratakan harga beli.',
      },
    ],
    sources: 'Logam Mulia / Pegadaian (harga harian), OJK (bank emas).',
  },
  guide: {
    reasons: [
      {
        claim: 'Panduan berisi angka kasar bertanggal',
        basis: 'Bunga, kupon, dan harga berubah tiap bulan. Tanggal dan sumber ditulis supaya kamu tahu kapan angka perlu dicek ulang.',
      },
      {
        claim: 'Tidak menyebut produk reksa dana tertentu',
        basis: 'Produk terbaik berubah tiap tahun; yang bertahan adalah cara memilih (jenis, biaya, ukuran dana, izin OJK).',
      },
    ],
    sources: 'Sumber dicantumkan di tiap panduan.',
  },
};
