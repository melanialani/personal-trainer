import type { InvestApp } from './investing.types';

/*
 * Investment apps in Indonesia (Finance → Invest → Apps). Content in Indonesian (by request). General education, not a
 * recommendation. Checked 16 Dec 2026 from news and official pages (fees change often; the app shows the current fee):
 * - Kontan Dec 2026 "Terdaftar atau berizin? Cara membaca register resmi aplikasi investasi" and the 2026 OJK-registered app list.
 * - Tring! replaced Pegadaian Digital on 8 Oct 2025 (detikFinance, Jawapos, Katadata, CNBC Indonesia 16 Oct 2025); Pegadaian
 *   bullion license Dec 2024 (OJK press release; CNN Indonesia 6 Jan 2025); Tabungan Emas from Rp10.000, Rp30.000/yr fee
 *   (Bisnis 3 Oct 2026; pegadaian.co.id); spread example Rp2.622.000 buy / Rp2.490.000 sell, 20 Aug 2026 (≈5%); buying paused
 *   29 Jan 2026 during the gold rush (Bisnis).
 * - Bareksa: APERD KEP-6/D.04/2016; Bareksa Saham via Ciptadana Sekuritas, RDN BCA, 2–5 working days (bareksa.com 2023, 2024);
 *   gold partners Treasury / Pegadaian / Indogold, spread 3,10–3,44% on 10 Nov 2026 (bareksa.com).
 * - Bibit + Stockbit >10 juta users; Bank Jago integration (Bisnis 6 Aug 2026; jago.com press release). Stockbit RDN BCA,
 *   Jago, Jago Syariah (Stockbit Snips); top broker by value Aug 2026 (Bisnis 2 Sep 2026); errors Nov 2025 (Bloomberg Technoz).
 * - Ajaib: fee 0,1513% buy / 0,2513% sell, +0,1% market order, mutual funds free (ajaib.co.id/biaya); RDN Permata, CIMB Niaga
 *   via OCTO from Aug 2026 (Bisnis 7 Aug 2026); Rp1,8 miliar trade-limit case Jun–Jul 2025 (Bisnis, Katadata, Kontan).
 * - IPOT / IPOT X (Indo Premier): IPOT X launched 24 Sep 2026 (Pasardana; Bisnis); gold ETF XGLD under POJK 2/2026 (Kontan);
 *   fee ≈0,19% / 0,29% (Cermati, Rankia 2026 — not on an official page).
 * - Pluang: Indonesian stocks since 23 Apr 2026 (Kontan); entities and gold custody (pluang.com/keamanan); >13 juta users.
 * - Treasury: withdrawal complaints and Bappebti examination, Dec 2026 (Kontan).
 * - Mirae Asset M-STOCK RDN Bank DBS (Kontan 2024); MOST in Livin' (Mandiri Sekuritas); RDN via BRImo (CNBC Jun 2026).
 * Not verified on an official page (shown with "±"): IPOT, Stockbit, Bibit and bank-broker stock fees; Bibit payment fees.
 */

export const INVEST_APPS: InvestApp[] = [
  {
    id: 'bibit',
    short: 'Bibit',
    name: 'Bibit',
    company: 'PT Bibit Tumbuh Bersama (satu grup dengan Stockbit)',
    license: 'APERD (agen penjual reksa dana) berizin OJK; mitra distribusi SBN. Saham ("Bibit Plus") dijalankan oleh Stockbit Sekuritas.',
    products: ['Reksa dana', 'SBN ritel', 'Obligasi FR', 'Saham'],
    banks:
      'Uang reksa dana masuk ke rekening bank kustodian tiap reksa dana (bukan ke rekening Bibit). Bayar gratis dari RDN Wallet / Bank Jago; dari e-wallet atau VA bank lain ada biaya kecil (± Rp2.500–3.100). Saham pakai RDN Jago atau BCA.',
    fees: 'Reksa dana 0% beli/jual (biaya manajer investasi sudah ada di NAB). Saham ± 0,15% beli / 0,25% jual. Pencairan ke bank berbeda bisa kena biaya transfer kecil.',
    minimum: 'Reksa dana mulai Rp10.000 (robo-advisor ± Rp100.000). SBN mulai Rp1 juta.',
    goodFor: 'Pemula pertama kali: robo-advisor (kuis profil risiko → portofolio otomatis), "Nabung Rutin" auto-debit, SBN di aplikasi yang sama.',
    watchOut: 'Pilihan reksa dana lebih sedikit dari Bareksa. Robo-advisor hanya memilih dari produk yang dijual di Bibit.',
  },
  {
    id: 'bareksa',
    short: 'Bareksa',
    name: 'Bareksa',
    company: 'PT Bareksa Portal Investasi',
    license: 'APERD berizin OJK (KEP-6/D.04/2016, perusahaan teknologi pertama); mitra distribusi SBN. Saham lewat mitra PT Ciptadana Sekuritas Asia.',
    products: ['Reksa dana', 'SBN ritel', 'Emas digital', 'Saham'],
    banks:
      'Reksa dana → rekening bank kustodian tiap reksa dana. Saham → RDN di BCA (dibuatkan otomatis, walau rekeningmu di bank lain). Emas → disimpan mitra yang kamu pilih: Pegadaian, Indogold, atau Treasury.',
    fees: 'Reksa dana umumnya 0%. Emas: selisih harga beli-jual (spread) ± 3,1–3,4% (10 Nov 2026). Saham: tarif promo 0,1%/0,2% pernah berlaku; cek tarif normal di aplikasi.',
    minimum: 'Reksa dana mulai ± Rp10.000–100.000. SBN mulai Rp1 juta.',
    goodFor: 'Membandingkan banyak reksa dana (200+), membeli SBN, dan emas dari beberapa mitra dalam satu aplikasi.',
    watchOut:
      'Pendaftaran saham 2–5 hari kerja. Mitra emas berbeda kualitasnya: Treasury sedang diperiksa Bappebti (Des 2026) karena keluhan pencairan — pilih mitra Pegadaian bila ragu.',
  },
  {
    id: 'stockbit',
    short: 'Stockbit',
    name: 'Stockbit',
    company: 'PT Stockbit Sekuritas Digital (kode broker XL)',
    license: 'Perusahaan efek / anggota bursa berizin OJK dan BEI.',
    products: ['Saham', 'Reksa dana (via Bibit)', 'SBN (via Bibit)'],
    banks: 'RDN (Rekening Dana Nasabah, rekening khusus atas namamu) di BCA, Bank Jago, atau Jago Syariah. RDN Jago bisa dibuka langsung di aplikasi.',
    fees: 'Saham ± 0,15% beli / 0,25% jual (sudah termasuk pungutan bursa, PPN, dan PPh jual 0,1%). Cek di aplikasi; promo sering berubah.',
    minimum: '1 lot = 100 lembar saham (contoh: harga Rp1.000 → Rp100.000 per lot).',
    goodFor: 'Belajar saham: forum diskusi per saham, data laporan keuangan, screener. Broker paling aktif di BEI (Agustus 2026).',
    watchOut: 'Komunitas bisa memicu ikut-ikutan (FOMO) saham gorengan. Beberapa kali gangguan aplikasi (2022, November 2025).',
  },
  {
    id: 'ajaib',
    short: 'Ajaib',
    name: 'Ajaib',
    company: 'PT Ajaib Sekuritas Asia (kripto: PT Kagum Teknologi Indonesia)',
    license: 'Perusahaan efek berizin OJK dan anggota BEI; kripto berizin OJK (sejak 2025).',
    products: ['Saham', 'Reksa dana', 'Obligasi', 'Saham AS', 'Kripto'],
    banks: 'RDN di Bank Permata; sejak Agustus 2026 juga CIMB Niaga (buka lewat OCTO).',
    fees: 'Saham 0,1513% beli / 0,2513% jual (resmi, termasuk pajak). Order "market" +0,1%. Reksa dana gratis beli/jual (beberapa MI mengenakan biaya jual).',
    minimum: 'Reksa dana mulai ± Rp10.000; saham 1 lot.',
    goodFor: 'Tampilan paling sederhana; biaya saham standar termurah di antara aplikasi besar (pakai order limit, bukan market).',
    watchOut:
      'Matikan / jangan pakai "trade limit" atau margin (utang untuk beli saham): kasus tagihan Rp1,8 miliar (2025) berawal dari fasilitas ini. Kripto dan saham AS di halaman depan menggoda spekulasi.',
  },
  {
    id: 'ipot',
    short: 'IPOT',
    name: 'IPOT / IPOT X',
    company: 'PT Indo Premier Sekuritas',
    license: 'Perusahaan efek / anggota bursa berizin OJK dan BEI; juga menjual reksa dana dan SBN.',
    products: ['Saham', 'Reksa dana', 'SBN & obligasi', 'ETF', 'ETF emas'],
    banks: 'RDN atas namamu; bank yang disebut panduan 2026: BCA, Permata, Mandiri, BCA Syariah (cek di aplikasi saat daftar).',
    fees: 'Saham ± 0,19% beli / 0,29% jual (lebih mahal dari Stockbit/Ajaib). Reksa dana di IPOTFund umumnya tanpa biaya beli/jual.',
    minimum: 'Reksa dana ± Rp100.000; saham 1 lot.',
    goodFor:
      'Satu aplikasi untuk saham, reksa dana, obligasi, ETF indeks, dan ETF emas (XGLD, aturan baru 2026). Fitur order otomatis (stop loss, take profit) dan banyak materi belajar.',
    watchOut: 'Fitur sangat banyak (IPOT X berbasis AI, Sep 2026) — bisa membingungkan dan memancing terlalu sering trading.',
  },
  {
    id: 'tring',
    short: 'Tring!',
    name: 'Tring! by Pegadaian',
    company: 'PT Pegadaian (grup BRI, BUMN)',
    license:
      'Lembaga keuangan diawasi OJK; pemegang izin usaha bulion ("bank emas") sejak Des 2024 — baru Pegadaian dan BSI yang punya. Tring! menggantikan aplikasi Pegadaian Digital sejak 8 Okt 2025 (pengguna lama daftar ulang).',
    products: ['Tabungan Emas', 'Cicil emas', 'Cetak emas fisik', 'Gadai'],
    banks:
      'Saldo emas tercatat di rekening Tabungan Emas atas namamu di Pegadaian, dijamin emas fisik Pegadaian. Top-up lewat VA BCA, BRI, BNI, Mandiri, Maybank, Permata, Muamalat, atau e-wallet. Terhubung dengan BRImo.',
    fees: 'Spread beli-jual ± 5%. Biaya titip Rp30.000/tahun (dipotong dari saldo; gratis tahun pertama bila buka lewat Tring!). Cetak 1 g ± Rp90.000–180.000 tergantung merek.',
    minimum: 'Top-up mulai Rp10.000.',
    goodFor: 'Menabung emas sedikit-sedikit dan nanti dicetak jadi emas batangan; ada cabang di seluruh Indonesia.',
    watchOut: 'Spread ± 5% → emas perlu disimpan lama (≥ 3–5 tahun) agar untung. Pembelian sempat ditutup sementara saat antrean ramai (29 Jan 2026).',
  },
  {
    id: 'pluang',
    short: 'Pluang',
    name: 'Pluang',
    company: 'Grup Pluang (PT Pluang Maju Sekuritas, PT Pluang Emas Sejahtera, PT Bumi Santosa Cemerlang, PT PG Berjangka)',
    license: 'Beberapa izin: saham Indonesia (OJK), emas digital (Bappebti), kripto (OJK), saham AS lewat bursa berjangka JFX.',
    products: ['Emas digital', 'Saham Indonesia', 'Saham AS', 'Reksa dana', 'Kripto'],
    banks: 'Emas dijamin emas fisik 1:1 yang menurut Pluang disimpan di Pegadaian (dicatat lembaga kliring KBI). Saham Indonesia (sejak Apr 2026) pakai RDN.',
    fees: 'Emas dan kripto pakai spread mengambang (cek harga beli vs jual sebelum transaksi). Biaya saham setelah promo: cek di aplikasi.',
    minimum: 'Mulai Rp10.000.',
    goodFor: 'Yang ingin satu aplikasi untuk emas, saham AS, dan saham Indonesia.',
    watchOut:
      'Banyak badan hukum dan regulator → lebih rumit bagi pemula. Saham AS lewat kontrak di bursa berjangka, bukan memiliki saham langsung di broker AS. Banyak produk spekulatif.',
  },
  {
    id: 'makmur',
    short: 'Makmur',
    name: 'Makmur',
    company: 'PT Inovasi Finansial Teknologi',
    license: 'APERD berizin OJK.',
    products: ['Reksa dana', 'Saham'],
    banks: 'Uang reksa dana masuk ke bank kustodian tiap reksa dana.',
    fees: 'Reksa dana umumnya tanpa biaya beli/jual; cek di aplikasi.',
    minimum: 'Cek di aplikasi.',
    goodFor: 'Alternatif Bibit/Bareksa untuk reksa dana (± 700 ribu investor).',
    watchOut: 'Lebih kecil; pilihan produk dan fitur cek dulu.',
  },
  {
    id: 'bank-brokers',
    short: 'Bank brokers',
    name: 'Aplikasi grup bank (MOST, BRIGHTS, BIONS, M-STOCK)',
    company: 'Mandiri Sekuritas (MOST, juga di Livin\'), BRI Danareksa (BRIGHTS), BNI Sekuritas (BIONS), Mirae Asset (M-STOCK)',
    license: 'Perusahaan efek / anggota bursa berizin OJK.',
    products: ['Saham', 'Reksa dana', 'SBN'],
    banks: 'RDN biasanya di bank grupnya (Mandiri, BRI, BNI); M-STOCK di Bank DBS. RDN BRI bisa dibuka lewat BRImo.',
    fees: 'Saham ± 0,15–0,18% beli / 0,25–0,28% jual (cek di aplikasi).',
    minimum: 'Saham 1 lot.',
    goodFor: 'Yang ingin semua di grup bank yang sudah dipakai sehari-hari.',
    watchOut: 'Aplikasi kadang kurang ramah pemula; pernah ada gangguan besar (MOST Mar 2023).',
  },
  {
    id: 'bank-apps',
    short: 'Bank apps',
    name: 'Aplikasi bank (myBCA, BRImo, Livin\', BSI)',
    company: 'Bank masing-masing (sebagai APERD / mitra distribusi)',
    license: 'Bank diawasi OJK; menjual reksa dana dan SBN sebagai agen.',
    products: ['Deposito', 'Reksa dana', 'SBN ritel', 'Tabungan Emas Pegadaian'],
    banks: 'Deposito di bank itu (dijamin LPS sampai Rp2 miliar). Reksa dana tetap di bank kustodian.',
    fees: 'Reksa dana dan SBN biasanya tanpa biaya beli; cek tiap produk.',
    minimum: 'Deposito biasanya mulai Rp1–10 juta; reksa dana dari Rp10.000 (BRImo); SBN Rp1 juta.',
    goodFor: 'Deposito dan SBN tanpa aplikasi baru.',
    watchOut: 'Pilihan reksa dana terbatas; kadang ditawari produk asuransi-investasi (unit link) yang biayanya tinggi.',
  },
];
