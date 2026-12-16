import type { CareGuide } from './careGuides';

/*
 * Investing guides (Finance → Invest tabs, also searchable in Finance → Guide). Content in Indonesian (by request).
 * General education, not investment advice or a product recommendation. Checked 16 Dec 2026 through news coverage of
 * official data (sources could not all be opened directly; figures marked "±" are rough):
 * - LPS: guarantee Rp2 miliar per depositor per bank, "3T" conditions; guarantee rate 4,25% bank umum / 6,50% BPR for
 *   1 Dec 2026 – 31 Jan 2027 (Bisnis 30 Nov 2026; Investortrust; Bloomberg Technoz); deposit rates of digital banks
 *   Nov–Dec 2026 (Bisnis 25 Nov & 4 Dec 2026); risk of rates above the guarantee rate (Bisnis 30 Sep 2026).
 * - Mutual funds: Infovesta index results per year from Bisnis (3 Jan 2022, 3 Jan 2025), Kontan (8 Jan 2026) and
 *   Kontan/Bisnis 2026 YTD (equity −23,29% to 30 Nov 2026; balanced −11,83%; fixed income −1,38% to end Oct); redemption
 *   at most T+7 (OJK rule cited by Bareksa); gains not an income-tax object for unit holders (UU PPh Pasal 4(3); DDTC).
 * - Stocks: dividend tax 10% final or exempt when reinvested ≥3 years (UU HPP, PMK 18/2021; DDTC); 0,1% final tax on
 *   sales; SIPF up to Rp200 juta per investor, only for lost assets (Katadata, Bisnis Apr 2026); ARB 7% until 31 Dec 2026,
 *   minimum price Rp1 and revised special-monitoring board from 28 Sep 2026 (BCA Sekuritas, Jawa Pos, Bisnis); IHSG
 *   8.646,94 end 2025 → 5.170,50 on 14 Dec 2026 (Bisnis/Kontan); MSCI index removals 1 Dec 2026.
 * - Retail government bonds: 2026 series and coupons ORI029 5,45/5,80%, SR024 5,55/5,90%, ST016 6,05/6,25% floor,
 *   ORI030 6,90/7,00%, SR025 6,80/6,90%, SBR015 6,75/6,85% floor, ST017 6,95/7,05% floor (Kemenkeu DJPPR via Bisnis,
 *   Kontan, Bareksa); 10% final tax on coupons (PP 91/2021); total retail SBN sales 2026 Rp167,33 triliun (DJPPR).
 * - Gold: Antam 24 Oct 2026 Rp2.540.000 sell / Rp2.335.000 buyback (Metro TV); record buyback Rp2.989.000 Jan 2026; spread
 *   ± 6–8%; gold ETFs on IDX from 10 Aug 2026 (POJK 2/2026); bank emas Pegadaian & BSI from 26 Feb 2025 (OJK); PMK 51/2025
 *   & 52/2025 on PPh 22 for gold bullion (pajak.go.id, DDTC).
 * - Crypto supervised by OJK since 10 Jan 2025 (POJK 27/2024); P2P lending TWP90 5,93% Oct 2026 (Kontan); TaniFund
 *   license revoked 3 May 2024, Investree 21 Oct 2024 (OJK); Akseleran default 2025 (Kontan, Bisnis).
 * - Opening accounts: KSEI AKSes (akses.ksei.co.id), SID/SRE/RDN (KSEI, Bareksa, Ajaib), SBN billing via MPN (Kemenkeu FAQ,
 *   Bareksa), Logam Mulia online queue (Bisnis), Satgas PASTI / IASC (OJK).
 * - Unused RDN (checked 16 Dec 2026): BCA RDN "tanpa biaya" (bca.co.id → RDN); CIMB Niaga RDN 0% interest below Rp100 juta
 *   (cimbniaga.co.id → RDN); 20% final tax on deposit / savings interest (PP 131/2000, PMK 212/2018; DDTC); RDN with Rp0
 *   balance can turn dormant (Pluang FAQ) or after ± 180 days without activity at some brokers (BNI Sekuritas via news);
 *   dormant investment accounts and re-activation (Pasardana 8 Jun 2026); bank accounts inactive 5 years = dormant under
 *   POJK 24/2025 (Bisnis 21 Dec 2025). Fees and interest of Permata RDN (Ajaib) not found on an official page.
 * - Beginner plan figures: the app's own conservative profile and scenarios (lib/investing.test.ts keeps them true).
 */

export const INVEST_DISCLAIMER =
  'Edukasi umum, bukan saran investasi atau rekomendasi produk. Angka per Desember 2026 dan bisa berubah; cek harga, kupon, biaya, dan izin terbaru di aplikasi serta situs OJK, LPS, Kemenkeu, dan KSEI sebelum memutuskan.';

export const INSTRUMENT_GUIDES: CareGuide[] = [
  {
    id: 'invest-compare',
    title: 'Beda deposito, reksa dana, SBN, saham, dan emas — ringkas',
    summary: 'Satu tabel: risiko, kisaran hasil, kapan bisa dicairkan, modal minimum, pajak, dan siapa yang menjamin.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Analogi sederhana',
        points: [
          'Deposito = meminjamkan uang ke bank dengan bunga tetap. Dijamin LPS (Lembaga Penjamin Simpanan) selama bunganya tidak melebihi bunga penjaminan.',
          'SBN ritel (Surat Berharga Negara) = meminjamkan uang ke negara. Dijamin undang-undang; kupon (bunga) dibayar tiap bulan.',
          'Reksa dana = "patungan" banyak orang yang dikelola manajer investasi profesional. Kamu memiliki unit; harga per unit disebut NAB (Nilai Aktiva Bersih).',
          'Saham = memiliki sebagian kecil perusahaan. Untung dari kenaikan harga dan dividen (bagi laba); bisa juga rugi besar.',
          'Emas = menyimpan nilai dalam bentuk logam. Tidak memberi bunga; untung hanya kalau harga naik melebihi selisih harga beli-jual (spread).',
        ],
      },
      {
        heading: 'Perbandingan utama',
        table: {
          columns: ['Instrumen', 'Risiko', 'Hasil kasar / tahun', 'Bisa dicairkan', 'Modal awal', 'Pajak', 'Penjamin / pengawas'],
          rows: [
            ['Tabungan bank', 'Sangat rendah', '0–1% (bank digital ± 3–4%)', 'Seketika', 'Kecil', 'Bunga 20% final', 'LPS s.d. Rp2 miliar; OJK'],
            ['Deposito', 'Rendah', '± 3–4,25% di bank besar; bank digital 5–8% tapi di atas 4,25% tidak dijamin LPS', 'Saat jatuh tempo (1–12 bulan); cair awal kena penalti', '± Rp1–10 juta', 'Bunga 20% final', 'LPS (bunga ≤ 4,25%); OJK'],
            ['Reksa dana pasar uang', 'Rendah', '± 3–5%', '1–2 hari kerja', 'Rp10.000', 'Tidak dipajaki untuk pemegang unit', 'OJK (tidak dijamin LPS)'],
            ['Reksa dana pendapatan tetap', 'Rendah–menengah', '± 4–7%; bisa minus saat suku bunga naik (2026: −1,4% s.d. Okt)', 's.d. 7 hari kerja', 'Rp10.000', 'Tidak dipajaki', 'OJK'],
            ['SBN ritel (ORI, SR, SBR, ST)', 'Sangat rendah', 'Kupon 2026: 5,45–7,05%', 'ORI/SR dijual di pasar sekunder; SBR/ST hanya pencairan awal s.d. 50%', 'Rp1 juta', 'Kupon 10% final', 'Negara (Kemenkeu)'],
            ['Reksa dana indeks / saham', 'Tinggi', 'Jangka panjang ± 6–10%, tapi bisa −20% s.d. −40% setahun', 's.d. 7 hari kerja', 'Rp10.000', 'Tidak dipajaki', 'OJK'],
            ['Saham langsung', 'Sangat tinggi', 'Sangat bervariasi; per saham bisa −50% atau lebih', '2 hari kerja setelah jual', '1 lot (100 lembar)', 'Jual 0,1% final; dividen 10% atau bebas', 'OJK, BEI, KSEI; SIPF s.d. Rp200 juta (hanya kehilangan aset)'],
            ['Emas', 'Menengah', 'Ikut harga emas; 10 th terakhir ± 15%/th, tapi bisa turun 20–30% dari puncak (2026)', 'Jual di aplikasi/butik', 'Rp10.000 (digital) / ± 0,5 g (fisik)', 'PPh 22 pada transaksi besar', 'Pegadaian/BSI: OJK; lainnya cek izin'],
          ],
        },
      },
      {
        heading: 'Cara memilih',
        points: [
          'Pakai kapan? < 1 tahun → tabungan, reksa dana pasar uang, deposito. 1–3 tahun → SBN ritel, reksa dana pendapatan tetap. ≥ 5 tahun → boleh sebagian ke reksa dana indeks/saham dan emas.',
          'Makin tinggi potensi hasil, makin besar kemungkinan turun dalam setahun. Tanyakan: "Kalau nilainya turun 30%, apakah aku panik dan menjual?" Kalau ya, kurangi porsi saham.',
          'Untuk pemula, reksa dana dan SBN lebih mudah daripada memilih saham satu per satu.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'invest-mutual-funds',
    title: 'Reksa dana: jenis, hasil 5 tahun terakhir, biaya, dan keamanannya',
    summary: 'Pasar uang, pendapatan tetap, campuran, saham, indeks/ETF. Uangmu disimpan di bank kustodian, bukan di aplikasi.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Siapa memegang apa',
        points: [
          'Manajer investasi (MI): mengelola dana dan memilih isinya (deposito, obligasi, saham).',
          'Bank kustodian: menyimpan uang dan aset reksa dana, terpisah dari MI dan dari aplikasi. Kalau aplikasinya tutup, asetmu tetap tercatat atas namamu.',
          'APERD (agen penjual, mis. Bibit, Bareksa, Ajaib, bank): hanya toko yang menjual. Uang pembelian masuk ke rekening reksa dana di bank kustodian.',
          'KSEI mencatat kepemilikanmu dengan SID (Single Investor Identification = "KTP investor"). Cek sendiri di akses.ksei.co.id — kalau tidak muncul di sana, itu tanda bahaya.',
        ],
      },
      {
        heading: 'Jenis reksa dana',
        table: {
          columns: ['Jenis', 'Isi utama', 'Risiko', 'Untuk dana yang dipakai'],
          rows: [
            ['Pasar uang', 'Deposito, obligasi < 1 tahun', 'Rendah', '< 1 tahun, dana darurat'],
            ['Pendapatan tetap', 'Mayoritas obligasi (SBN, korporasi)', 'Rendah–menengah', '1–3 tahun'],
            ['Campuran', 'Saham + obligasi + pasar uang', 'Menengah', '3–5 tahun'],
            ['Saham', 'Mayoritas saham pilihan MI', 'Tinggi', '≥ 5 tahun'],
            ['Indeks / ETF', 'Meniru indeks (mis. LQ45, IDX30); ETF diperjualbelikan di bursa seperti saham', 'Tinggi', '≥ 5 tahun; biaya biasanya lebih rendah'],
            ['Syariah', 'Versi syariah dari jenis di atas', 'Sesuai isinya', 'Sesuai jenisnya'],
          ],
        },
      },
      {
        heading: 'Hasil indeks reksa dana Infovesta per tahun',
        table: {
          columns: ['Tahun', 'Pasar uang', 'Pendapatan tetap', 'Campuran', 'Saham'],
          rows: [
            ['2021', '+3,3%', '+2,3%', '+4,9%', '+1,0%'],
            ['2022', '± +2,6%', 'tidak ditemukan', 'tidak ditemukan', '± −2,1%'],
            ['2023', '± +2,5–3,9%', '± +3,5%', '+0,9%', '± −3,7%'],
            ['2024', '+4,6%', '+3,3%', '−1,1%', '−8,9%'],
            ['2025 (s.d. Nov)', '+4,1%', '+6,6%', '+13,3%', '+17,3%'],
            ['2026 (s.d. Okt/Nov)', 'positif kecil', '−1,4%', '−11,8%', '−23,3%'],
          ],
        },
      },
      {
        heading: 'Pelajaran dari tabel',
        points: [
          'Dalam 5 tahun terakhir, reksa dana pasar uang dan pendapatan tetap justru lebih stabil (± 3–5% setahun); rata-rata reksa dana saham negatif.',
          'Saham tidak otomatis "paling untung" walau jangka panjang. Hasilnya sangat bergantung kapan masuk — makanya beli bertahap (rutin tiap bulan), bukan sekaligus.',
          'Pilih reksa dana dengan dana kelolaan besar, biaya rendah, dan rekam jejak ≥ 5 tahun; bandingkan dengan indeks pembandingnya, bukan hanya hasil 1 tahun.',
        ],
      },
      {
        heading: 'Biaya, pajak, dan waktu',
        points: [
          'Biaya beli/jual di aplikasi umumnya Rp0; biaya pengelolaan MI dan kustodian sudah dipotong di NAB (cek "biaya" di prospektus / fund fact sheet).',
          'Keuntungan reksa dana tidak dipajaki untuk pemegang unit, tetapi tetap dilaporkan sebagai harta di SPT.',
          'Pencairan: pasar uang 1–2 hari kerja; jenis lain paling lambat 7 hari bursa. Order sebelum jam batas (± 11.00–13.00 WIB) memakai NAB hari itu.',
          'Reksa dana tidak dijamin LPS — nilainya bisa turun.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'invest-sbn',
    title: 'SBN ritel: ORI, SR, SBR, ST — "meminjamkan uang ke negara"',
    summary: 'Mulai Rp1 juta, kupon dibayar tiap bulan, dijamin negara. Seri 2026 dan jadwal yang biasa berulang tiap tahun.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Empat jenis',
        table: {
          columns: ['Seri', 'Kupon', 'Bisa dijual sebelum jatuh tempo?', 'Catatan'],
          rows: [
            ['ORI (Obligasi Negara Ritel)', 'Tetap', 'Ya, di pasar sekunder (harga bisa di atas/bawah modal)', 'Konvensional'],
            ['SR (Sukuk Ritel)', 'Tetap', 'Ya, di pasar sekunder', 'Syariah'],
            ['SBR (Savings Bond Ritel)', 'Mengambang, ada batas bawah', 'Tidak; hanya pencairan awal s.d. 50% pada jendela tertentu', 'Kupon ikut naik kalau BI Rate naik, tidak turun di bawah kupon awal'],
            ['ST (Sukuk Tabungan)', 'Mengambang, ada batas bawah', 'Tidak; pencairan awal s.d. 50%', 'Syariah'],
          ],
        },
      },
      {
        heading: 'Seri tahun 2026',
        table: {
          columns: ['Seri', 'Masa penawaran', 'Tenor', 'Kupon / tahun'],
          rows: [
            ['ORI029', '26 Jan – 19 Feb', '3 / 6 th', '5,45% / 5,80%'],
            ['SR024', '6 Mar – 15 Apr', '3 / 5 th', '5,55% / 5,90%'],
            ['ST016', '8 Mei – 3 Jun', '2 / 4 th', '6,05% / 6,25% (kini 7,05% / 7,25% setelah BI Rate naik)'],
            ['ORI030', '6 – 30 Jul', '3 / 6 th', '6,90% / 7,00%'],
            ['SR025', '21 Agu – 16 Sep', '3 / 5 th', '6,80% / 6,90%'],
            ['SBR015', '28 Sep – 22 Okt', '2 / 4 th', '6,75% / 6,85% (batas bawah)'],
            ['ST017', '6 Nov – 2 Des', '2 / 4 th', '6,95% / 7,05% (batas bawah)'],
          ],
        },
      },
      {
        heading: 'Hal penting',
        points: [
          'Minimum Rp1 juta, kelipatan Rp1 juta. Kupon dipotong pajak 10% final (kupon 7% → bersih ± 6,3%).',
          'Jadwal biasanya mirip tiap tahun: ORI Jan–Feb, SR Mar–Apr, ST Mei–Jun, ORI Jul, SR Agu–Sep, SBR Sep–Okt, ST Nov–Des. Per 16 Des 2026 tidak ada seri yang sedang ditawarkan; seri berikutnya kemungkinan Januari 2027 — pantau djppr.kemenkeu.go.id.',
          'Kupon masuk tiap bulan ke rekening bankmu — cocok untuk "gaji tambahan" bulanan atau ditabung lagi.',
          'Sambil menunggu masa penawaran, simpan dulu di reksa dana pasar uang.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'invest-stocks',
    title: 'Saham: cara kerja, biaya, pajak, dan pelajaran 2026',
    summary: 'Lot, RDN, biaya beli-jual, dividen, ARB, papan pemantauan khusus — dan kenapa IHSG bisa turun 40% dalam setahun.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    alert: '2026: IHSG turun dari 8.647 (akhir 2025) ke ± 5.171 (14 Des 2026), sekitar −40%. Saham hanya untuk uang yang tidak dipakai ≥ 5 tahun.',
    sections: [
      {
        heading: 'Istilah dasar',
        points: [
          'Lot = 100 lembar. Harga Rp1.000 per lembar → 1 lot Rp100.000.',
          'RDN (Rekening Dana Nasabah) = rekening bank khusus atas namamu untuk transaksi saham. Uang tidak pernah masuk ke rekening perusahaan sekuritas.',
          'SRE (Sub Rekening Efek) di KSEI = "lemari" tempat sahammu dicatat; SID = nomor investor tunggalmu.',
          'Setelmen T+2: uang/saham berpindah 2 hari bursa setelah transaksi.',
          'Dividen = bagian laba yang dibagikan ke pemegang saham, masuk otomatis ke RDN.',
        ],
      },
      {
        heading: 'Biaya dan pajak',
        points: [
          'Biaya broker ± 0,15% beli / 0,25% jual (sudah termasuk pungutan bursa, PPN, dan PPh final 0,1% saat jual). Beli lalu jual lagi = ± 0,4% hilang.',
          'Pajak dividen 10% final, atau bebas jika dividen diinvestasikan kembali di Indonesia minimal 3 tahun (aturan UU HPP; lapor di SPT).',
          'SIPF (dana perlindungan pemodal) mengganti s.d. Rp200 juta per investor hanya jika aset hilang karena pelanggaran broker/kustodian — bukan karena harga turun.',
        ],
      },
      {
        heading: 'Aturan yang sedang berlaku (cek BEI, sering berubah)',
        points: [
          'ARB (auto rejection bawah, batas turun harian) sementara 7% sampai 31 Des 2026; aturan 2027 belum pasti.',
          'Sejak 28 Sep 2026 harga minimum saham Rp1 (dulu Rp50) dan kriteria Papan Pemantauan Khusus direvisi.',
          'Hindari saham bernotasi khusus atau di papan Full Call Auction — likuiditasnya rendah dan rawan digoreng.',
        ],
      },
      {
        heading: 'Pelajaran untuk pemula',
        points: [
          'Untuk modal kecil, reksa dana indeks atau ETF indeks lebih aman daripada memilih 1–3 saham: satu perusahaan bisa bangkrut, indeks berisi puluhan perusahaan.',
          'Kalau ingin belajar saham langsung, pakai porsi kecil (≤ 10–15% dari total), pilih perusahaan besar yang labanya stabil dan rutin membagi dividen.',
          'Jangan pakai margin / trade limit (utang untuk beli saham), jangan ikut "saham gorengan" dari grup atau influencer.',
          'Beli bertahap tiap bulan. Penurunan seperti 2026 adalah kesempatan membeli lebih murah bagi yang horizon 10 tahun — tapi tidak ada jaminan cepat pulih.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'invest-gold',
    title: 'Emas: fisik, digital, bank emas, atau ETF emas?',
    summary: 'Spread, pajak, biaya titip, dan kinerja 10 tahun. Emas bukan penghasil bunga — fungsinya pelindung nilai.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Empat cara memiliki emas',
        table: {
          columns: ['Cara', 'Contoh', 'Kelebihan', 'Kekurangan'],
          rows: [
            ['Emas batangan fisik', 'Antam Logam Mulia, UBS, Galeri24', 'Dipegang sendiri, tanpa risiko aplikasi', 'Spread ± 6–11%, perlu tempat aman, sertifikat harus dijaga'],
            ['Tabungan emas / bank emas', 'Tring! by Pegadaian, BSI', 'Mulai Rp10.000, diawasi OJK, bisa dicetak', 'Spread ± 5%, biaya titip Rp30.000/th'],
            ['Emas digital aplikasi lain', 'Pluang, Treasury, Indogold (lewat Bareksa/GoPay)', 'Spread bisa lebih kecil (± 3%)', 'Risiko platform: cek izin dan kasus (Treasury diperiksa Bappebti, Des 2026)'],
            ['ETF emas di bursa', 'XGLD dan ETF emas lain (sejak Agu 2026)', 'Dibeli seperti saham, spread kecil', 'Perlu rekening saham; produk baru'],
          ],
        },
      },
      {
        heading: 'Harga dan kinerja',
        points: [
          'Antam (harga jual) ± Rp588 ribu/gram (akhir 2016) → Rp2,5 juta (akhir 2025) → rekor ± Rp3,17 juta (29 Jan 2026) → Rp2,495 juta (14 Des 2026). Naik ± 15% setahun dalam 10 tahun, tapi turun ± 21% dari puncak dalam 11 bulan.',
          'Spread: beli emas hari ini lalu jual hari itu juga langsung rugi ± 5–11% (Antam 14 Des 2026: jual Rp2.495.000, buyback Rp2.223.000). Butuh kenaikan harga beberapa tahun untuk menutupnya.',
          'Kenaikan 10 tahun terakhir sangat kuat (rupiah melemah + bank sentral dunia memborong emas). Jangan berasumsi terulang sama besarnya.',
        ],
      },
      {
        heading: 'Pajak (aturan 2025, cek ke penjual)',
        points: [
          'PMK 51/2025 (berlaku 1 Agu 2025): pembelian emas batangan oleh konsumen akhir tidak dipungut PPh 22.',
          'Jual kembali ke lembaga bulion (mis. Pegadaian) ≤ Rp10 juta tidak dipungut; > Rp10 juta kena PPh 22 0,25%. Buyback di butik Antam masih disebut 1,5% (NPWP) / 3% — tanyakan saat transaksi.',
        ],
      },
      {
        heading: 'Berapa porsinya?',
        points: [
          'Umumnya 5–20% dari investasi. Fungsinya penyeimbang saat saham dan rupiah sedang jatuh, bukan mesin utama pertumbuhan.',
          'Beli rutin sedikit-sedikit; hindari membeli banyak sekaligus saat harga sedang ramai diberitakan naik.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'invest-deposits',
    title: 'Deposito & bank digital: bunga tinggi tidak selalu dijamin LPS',
    summary: 'Bunga penjaminan LPS kini 4,25%. Deposito 6–9% di bank digital: bagian ini bisa tidak dijamin.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Syarat dijamin LPS ("3T")',
        points: [
          'Tercatat di pembukuan bank; Tingkat bunga tidak melebihi Tingkat Bunga Penjaminan (TBP) LPS; Tidak melakukan tindakan yang merugikan bank (mis. kredit macet).',
          'TBP 1 Des 2026 – 31 Jan 2027: 4,25% untuk bank umum, 6,50% untuk BPR (diperbarui tiap beberapa bulan di lps.go.id).',
          'Bunga di atas TBP — termasuk lewat cashback/hadiah — bisa membuat simpanan tidak dijamin.',
        ],
      },
      {
        heading: 'Bunga yang ditawarkan (Nov–Des 2026, berubah cepat)',
        table: {
          columns: ['Bank', 'Tabungan', 'Deposito 12 bulan'],
          rows: [
            ['Bank besar', '± 0–1%', '± 3–4%'],
            ['SeaBank', '3,5%', '± 6%'],
            ['blu by BCA Digital', '± 3–4%', '± 4%'],
            ['Bank Jago', 'Kantong terkunci ± 4%', '± 5–6,25%'],
            ['Krom, Allo, Superbank', '—', '± 6–8% (di atas TBP!)'],
          ],
        },
      },
      {
        heading: 'Cara memakai',
        points: [
          'Bunga deposito dipotong pajak 20%: bunga 4% → bersih 3,2%.',
          'Deposito cocok untuk uang yang pasti dipakai di tanggal tertentu (mis. 12 bulan lagi). Untuk fleksibel, reksa dana pasar uang hasilnya mirip dan bisa dicairkan kapan saja.',
          'Kalau tergiur bunga di atas TBP, batasi jumlahnya dan sadari risikonya.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'invest-avoid',
    title: 'Kripto, saham AS, dan P2P lending: hati-hati untuk pemula',
    summary: 'Legal bukan berarti aman. Kasus gagal bayar P2P 2024–2026 dan risiko kripto.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Kripto',
        points: [
          'Diawasi OJK sejak 10 Jan 2025; hanya gunakan pedagang di daftar resmi (whitelist) OJK.',
          'Harga bisa naik atau turun 50–80% dalam setahun. Kalau mau mencoba, pakai uang yang siap hilang (≤ 5% dari investasi), bukan dari Rp50 juta inti.',
        ],
      },
      {
        heading: 'Saham AS lewat aplikasi',
        points: [
          'Beberapa aplikasi menjual saham AS sebagai kontrak di bursa berjangka (bukan memiliki saham langsung di broker AS). Ada risiko kurs, pajak AS atas dividen, dan risiko platform.',
          'Untuk pemula, eksposur luar negeri cukup lewat reksa dana global/offshore berizin OJK bila ingin.',
        ],
      },
      {
        heading: 'P2P lending (pindar) sebagai pemberi dana',
        points: [
          'Tidak dijamin LPS; kalau peminjam gagal bayar, uangmu yang hilang.',
          'Tingkat gagal bayar > 90 hari (TWP90) industri naik ke 5,93% (Okt 2026), di atas batas aman 5%.',
          'Contoh: TaniFund (izin dicabut Mei 2024), Investree (izin dicabut Okt 2024), Akseleran (gagal bayar ± Rp178 miliar, 2025).',
          'Kasus eFishery (2025) bukan P2P, tapi pengingat: perusahaan populer pun bisa memalsukan laporan.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
];

export const START_GUIDES: CareGuide[] = [
  {
    id: 'start-order',
    title: 'Urutan memulai dengan Rp50 juta',
    summary: 'Dari dana darurat sampai investasi rutin — langkah praktis bulan pertama.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Langkah',
        points: [
          '1. Hitung dana darurat (halaman Emergency Fund). Simpan dulu bagian itu di tabungan dan reksa dana pasar uang. Kalau dana darurat belum ada, Rp50 juta ini sebagian besar untuk itu dulu.',
          '2. Lunasi utang berbunga tinggi (kartu kredit, paylater, pinjol) — "untung" pasti 20–40% setahun.',
          '3. Pilih profil risiko di tab My plan. Pemula yang belum pernah melihat investasinya turun: mulai dari Konservatif atau Moderat.',
          '4. Buka 1–2 aplikasi saja: satu untuk reksa dana + SBN (mis. Bibit atau Bareksa), satu untuk emas (mis. Tring! by Pegadaian). Rekening saham opsional.',
          '5. Masukkan porsi pasar uang dan pendapatan tetap sekarang. Porsi saham/indeks dan emas dibeli bertahap 6–12 bulan (mis. 1/6 tiap bulan) supaya tidak masuk di harga puncak.',
          '6. Saat SBN ritel dibuka (biasanya Jan, Mar, Mei, Jul, Agu, Sep, Nov), pindahkan porsi SBN dari pasar uang.',
          '7. Setahun sekali kembalikan ke porsi awal (rebalancing): jual yang naik banyak, tambah yang tertinggal.',
          '8. Cek semua kepemilikan di AKSes KSEI dan catat tiap pembelian di tab My investments (produk, aplikasi, tanggal, nominal) untuk melihat sisa yang belum dibeli.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'start-from-deposits',
    title: 'Dari deposito ke investasi: rencana konservatif Rp50 juta',
    summary: 'Untuk yang selama ini hanya main deposito: porsi tiap instrumen, langkah awal, dan perkiraan hasil 10 tahun dibanding deposito saja.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Porsi tiap profil (persen dari uang yang diinvestasikan)',
        table: {
          columns: ['Instrumen', 'Konservatif', 'Moderat', 'Agresif'],
          rows: [
            ['Reksa dana pasar uang', '30%', '15%', '5%'],
            ['SBN ritel / RD pendapatan tetap', '50%', '35%', '20%'],
            ['Emas', '10%', '15%', '15%'],
            ['Reksa dana indeks saham', '10%', '30%', '45%'],
            ['Saham satuan', '0%', '5%', '15%'],
            ['Perkiraan turun di tahun buruk', '± 9%', '± 20%', '± 30%'],
            ['Cocok untuk uang yang tidak dipakai', '≥ 2 tahun', '≥ 5 tahun', '≥ 10 tahun'],
          ],
        },
      },
      {
        heading: 'Kenapa konservatif dulu',
        points: [
          'Belum pernah melihat investasi turun. Profil konservatif paling mirip deposito: 80% di pasar uang dan SBN yang hampir tidak pernah turun.',
          'Tahun buruk diperkirakan memotong ± 9% (± Rp4,5 juta dari Rp50 juta) — terasa, tapi tidak membuat panik jual.',
          'Setelah 1–2 tahun nyaman, porsi reksa dana indeks bisa dinaikkan ke arah moderat.',
        ],
      },
      {
        heading: 'Rencana Rp50 juta (konservatif)',
        table: {
          columns: ['Porsi', 'Nominal', 'Di mana / cara masuk'],
          rows: [
            ['Pasar uang 30%', 'Rp15 juta', 'Reksa dana pasar uang, beli sekaligus sekarang.'],
            ['SBN 50%', 'Rp25 juta', 'Tunggu penawaran SBN ritel berikutnya (ORI biasanya awal tahun). Sementara parkir di reksa dana pasar uang.'],
            ['Emas 10%', 'Rp5 juta', 'Tring! (Pegadaian) atau emas Bareksa mitra Pegadaian, ± Rp500 ribu/bulan selama 10 bulan.'],
            ['Reksa dana indeks 10%', 'Rp5 juta', '± Rp830 ribu/bulan selama 6 bulan (fitur beli rutin).'],
            ['Saham satuan 0%', '—', 'Belum perlu.'],
          ],
        },
      },
      {
        heading: 'Perkiraan setelah 10 tahun (tanpa tambahan bulanan)',
        table: {
          columns: ['Skenario', 'Konservatif', 'Semua di pasar uang / deposito'],
          rows: [
            ['Pesimis', '± Rp70 juta', '± Rp64 juta'],
            ['Dasar', '± Rp87 juta', '± Rp72 juta'],
            ['Optimis', '± Rp106 juta', '± Rp80 juta'],
          ],
        },
        text: 'Perkiraan app sendiri (bukan janji), dihitung dari asumsi hasil per tahun di tab Instruments. Ubah angka di tab My plan untuk melihat versi kamu.',
      },
      {
        heading: 'Langkah memulai',
        points: [
          '1. Dana darurat tetap terpisah (halaman Emergency Fund). Rp50 juta ini hanya uang yang tidak dipakai ≥ 2 tahun.',
          '2. Pakai akun yang sudah ada. Bareksa sudah menjual reksa dana, SBN, dan emas (pilih mitra Pegadaian); tidak perlu buka Bibit. Untuk emas terpisah, Tring! (Pegadaian).',
          '3. Masukkan Rp40 juta (porsi pasar uang + SBN) ke reksa dana pasar uang sekarang.',
          '4. Atur beli rutin bulanan untuk emas dan reksa dana indeks.',
          '5. Saat SBN ritel dibuka, cairkan Rp25 juta dari pasar uang dan beli SBN (minimal Rp1 juta per seri).',
          '6. Catat tiap pembelian di tab My investments; cek kepemilikan di AKSes KSEI.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'start-unused-rdn',
    title: 'Punya RDN tapi tidak dipakai: ada biaya atau pajak?',
    summary: 'RDN (rekening dana nasabah) dari Ajaib, Bareksa, Stockbit, dll. yang dibiarkan kosong: umumnya tanpa biaya admin, tapi bisa jadi dormant.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Apa itu RDN',
        text: 'Rekening bank khusus atas namamu untuk transaksi saham, dibuka otomatis saat daftar di sekuritas (Ajaib: Permata / CIMB Niaga; Bareksa Saham: BCA; Stockbit: BCA / Jago). Analogi: dompet khusus untuk belanja saham — uangnya di bank, bukan di aplikasi. Reksa dana tidak memakai RDN.',
      },
      {
        heading: 'Biaya dan pajak',
        table: {
          columns: ['Hal', 'Umumnya', 'Catatan'],
          rows: [
            ['Biaya admin bulanan', 'Tidak ada', 'Contoh: BCA menulis RDN "tanpa biaya". Tidak ada saldo minimal yang dipotong.'],
            ['Bunga', 'Kecil atau 0%', 'Contoh: CIMB Niaga 0% untuk saldo di bawah Rp100 juta. Bunga RDN Permata (Ajaib) tidak ditemukan di situs resmi — tanya ke Ajaib.'],
            ['Pajak', 'Hanya atas bunga, 20% final', 'Saldo Rp0 → tidak ada bunga → tidak ada pajak. Tidak ada pajak karena "tidak dipakai".'],
            ['Tarik dana ke bank lain', 'Bisa kena biaya transfer', 'Tarik lewat aplikasi sekuritas (bukan langsung dari bank).'],
          ],
        },
      },
      {
        heading: 'Risiko kalau dibiarkan',
        points: [
          'Bisa berstatus dormant (tidak aktif): ada yang saat saldo Rp0, ada yang setelah ± 180 hari tanpa transaksi, tergantung sekuritas dan bank. Rekening bank yang tidak aktif 5 tahun dianggap dormant (POJK 24/2025).',
          'Akun dormant perlu diaktifkan lagi lewat customer service sekuritas sebelum bisa transaksi; kadang perlu verifikasi ulang.',
          'SID (nomor tunggal investor) tetap berlaku, dan saham yang pernah dibeli tetap tercatat di KSEI atas namamu.',
        ],
      },
      {
        heading: 'Yang perlu dilakukan',
        points: [
          'Tidak perlu menutup. Kalau tidak dipakai, biarkan saja — tidak ada biaya yang menumpuk.',
          'Kalau ada saldo kecil yang tersisa, tarik ke rekening bank pribadimu.',
          'Kalau nanti mau mulai saham (porsi saham di profil moderat/agresif), pakai RDN yang sudah ada; tidak perlu buka sekuritas baru.',
          'Untuk kepastian, tanyakan ke customer service Ajaib dan Bareksa: "Apakah RDN saya ada biaya, bunga, atau status dormant?"',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'start-mutual-fund',
    title: 'Cara membuka reksa dana (Bibit, Bareksa, Ajaib, dll.)',
    summary: 'KTP, rekening bank atas nama sendiri, selfie — biasanya aktif dalam 1 hari.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Siapkan',
        points: ['e-KTP (WNI, ≥ 17 tahun)', 'Rekening bank atas nama sendiri', 'Email dan nomor HP aktif', 'NPWP tidak wajib (cukup surat pernyataan di aplikasi)'],
      },
      {
        heading: 'Langkah',
        points: [
          '1. Unduh aplikasi APERD berizin OJK dari Play Store / App Store resmi.',
          '2. Daftar, isi data diri, foto KTP dan selfie, tanda tangan digital.',
          '3. Isi kuesioner profil risiko (konservatif / moderat / agresif).',
          '4. Tunggu verifikasi dan pembuatan SID oleh KSEI — biasanya ≤ 1×24 jam.',
          '5. Pilih produk (mis. reksa dana pasar uang), masukkan nominal (mulai Rp10.000), bayar lewat VA/transfer/e-wallet.',
          '6. Untuk rutin: aktifkan fitur beli otomatis tiap bulan (auto-debit / nabung rutin).',
          '7. Menjual: pilih jual → uang masuk ke rekening bank atas namamu (pasar uang 1–2 hari, lainnya s.d. 7 hari kerja).',
          '8. Daftar di akses.ksei.co.id (Individu Lokal, pakai SID) dan pastikan reksa danamu tercatat di menu Portofolioku → Saldo.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'start-stocks',
    title: 'Cara membuka rekening saham (Stockbit, Ajaib, IPOT, dll.)',
    summary: 'Pilih sekuritas anggota bursa, buka RDN, setor dana, beli lot pertama dengan order limit.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Langkah',
        points: [
          '1. Pilih perusahaan sekuritas berizin OJK dan anggota BEI (cek nama PT-nya di ojk.go.id dan idx.co.id).',
          '2. Daftar di aplikasi: e-KTP, NPWP (opsional), rekening bank atas nama sendiri, foto KTP + selfie, tanda tangan digital; sebagian minta video call.',
          '3. Pilih bank RDN (mis. Stockbit: BCA/Jago; Ajaib: Permata/CIMB Niaga; Bareksa: BCA). Sekuritas membukakan SID, SRE, dan RDN — dari hitungan menit sampai beberapa hari kerja.',
          '4. Setor dana ke nomor RDN (atas namamu), bukan ke rekening sekuritas.',
          '5. Beli pertama: cari kode saham/ETF → pilih order limit (tentukan harga) → jumlah lot → PIN. Hindari order market dan saham di papan pemantauan khusus.',
          '6. Matikan fitur margin / trade limit bila ada.',
          '7. Cek saham di AKSes KSEI (Portofolioku → Saldo → Ekuitas) dan mutasi RDN di bank.',
          '8. Dividen masuk RDN otomatis. Catat untuk SPT tahunan.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'start-sbn',
    title: 'Cara membeli SBN ritel (ORI, SR, SBR, ST)',
    summary: 'Daftar di mitra distribusi, pesan saat masa penawaran, bayar kode billing — kupon masuk tiap bulan.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Langkah',
        points: [
          '1. Daftar di mitra distribusi resmi Kemenkeu: bank (BCA, Mandiri, BRI, BNI, CIMB Niaga, Permata, dll.), sekuritas, atau fintech (Bibit, Bareksa). Daftar per seri ada di djppr.kemenkeu.go.id.',
          '2. Lengkapi SID, rekening dana (rekening bank atas namamu untuk kupon), dan rekening surat berharga (biasanya dibuatkan otomatis).',
          '3. Saat masa penawaran: pilih seri dan tenor, masukkan nominal (min. Rp1 juta, kelipatan Rp1 juta).',
          '4. Dapat kode billing → bayar lewat m-banking/ATM menu Penerimaan Negara (MPN) sebelum batas waktu (bisa hanya beberapa jam) → simpan NTPN sebagai bukti.',
          '5. Tunggu tanggal setelmen; SBN tercatat atas namamu.',
          '6. Kupon (sudah dipotong pajak 10%) masuk tiap bulan; pokok kembali utuh saat jatuh tempo.',
          'Jangan pernah membayar SBN ke rekening pribadi — hanya lewat kode billing resmi.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'start-gold',
    title: 'Cara membeli emas: Tring! by Pegadaian dan emas fisik',
    summary: 'Tabungan emas mulai Rp10.000, cetak jadi batangan, atau beli batangan di Logam Mulia / Pegadaian.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Tabungan emas di Tring! (pengganti Pegadaian Digital)',
        points: [
          '1. Unduh Tring! by Pegadaian (pengguna Pegadaian Digital lama perlu daftar ulang).',
          '2. Daftar dengan nomor HP, e-KTP, selfie; buka rekening Tabungan Emas — aktif dalam hitungan menit.',
          '3. Beli/top-up mulai Rp10.000 lewat VA bank atau e-wallet. Biaya titip Rp30.000/tahun (gratis tahun pertama lewat Tring!).',
          '4. Jual (buyback) di aplikasi → uang ke rekening bank; atau cetak jadi batangan bila saldo ≥ 1 gram (bayar biaya cetak).',
          '5. Bandingkan harga beli vs harga jual (spread) sebelum transaksi.',
        ],
      },
      {
        heading: 'Emas batangan fisik',
        points: [
          'Antam: beli di logammulia.com atau butik (pakai antrean online, bawa KTP asli), atau official store Antam di marketplace.',
          'Pegadaian / Galeri24: beli di cabang atau aplikasi; tersedia cicilan.',
          'Simpan sertifikat dan kemasan (dibutuhkan saat dijual kembali). Simpan di tempat aman / safe deposit box.',
          'Jual kembali: Antam di butik Logam Mulia; Galeri24 di Galeri24/Pegadaian. Transaksi > Rp10 juta bisa kena PPh 22.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'start-safety',
    title: 'Cek keamanan sebelum menaruh uang',
    summary: 'Legal (izin OJK) dan logis (hasil masuk akal). Tanda bahaya investasi bodong.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Cek',
        points: [
          'Izin: cari nama PT (bukan nama aplikasi) di ojk.go.id — perusahaan efek, APERD, bank, pedagang aset kripto, pindar berizin. Emas digital non-Pegadaian: cek juga bappebti.go.id.',
          'Kepemilikan: reksa dana, saham, dan SBN-mu harus muncul di AKSes KSEI (akses.ksei.co.id).',
          'Lapor investasi ilegal ke Satgas PASTI (sipasti.ojk.go.id); penipuan transfer ke IASC (iasc.ojk.go.id). Kontak OJK 157.',
        ],
      },
      {
        heading: 'Tanda bahaya',
        points: [
          'Janji hasil pasti dan tinggi (mis. 5% per bulan) tanpa risiko.',
          'Diminta transfer ke rekening pribadi, bukan VA / RDN / kode billing atas nama produk.',
          'Bonus mengajak teman (skema piramida), "kesempatan terbatas", dipromosikan influencer.',
          'Hanya "terdaftar" di Kemenkumham atau berbentuk koperasi, tanpa izin OJK untuk produk investasinya.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
];

export const HISTORY_GUIDES: CareGuide[] = [
  {
    id: 'history-lessons',
    title: 'Pelajaran 10 tahun terakhir (akhir 2016 – Des 2026)',
    summary: 'Emas juara, saham datar karena 2026 jatuh 40%, deposito hampir hanya menyamai inflasi.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Hasil rata-rata per tahun',
        table: {
          columns: ['Aset', 'Per tahun', 'Catatan'],
          rows: [
            ['Emas Antam (harga jual)', '± +15,5%', 'Dijual kembali (buyback) ± +14%. Didorong rupiah melemah dan emas dunia ×3,2.'],
            ['SBN ritel (ORI ditahan sampai jatuh tempo)', '± +5,5%', 'Kupon 4,9–8,25% dikurangi pajak 10%. Stabil.'],
            ['Dolar AS (tunai)', '± +3,2%', 'Rupiah melemah dari Rp13.436 ke ± Rp18.423.'],
            ['Inflasi (kenaikan harga)', '± +2,9%', 'Total ± +32%: belanja Rp10 juta dulu kini ± Rp13,2 juta.'],
            ['Deposito bank besar (setelah pajak)', '± +2,5–3,8%', 'Setelah inflasi hampir nol.'],
            ['IHSG (harga, tanpa dividen)', '± −0,2%', 'Akhir 2015 – akhir 2025 justru +6,5%/th. Dividen ± 2–3%/th tidak termasuk.'],
          ],
        },
      },
      {
        heading: 'Yang bisa dipelajari',
        points: [
          'Hasil saham sangat bergantung pada tahun mulai dan selesai. IHSG +6,5%/th (2015–2025) berubah jadi ± 0%/th (2016–2026) hanya karena satu tahun buruk. Karena itu: beli bertahap, dan jangan butuh uangnya di tahun yang jelek.',
          'Krisis datang berkala: 2018 (rupiah), 2020 (COVID, IHSG −37% dalam 3 bulan), 2025 (trading halt dua kali), 2026 (MSCI, perang, −40%). Dalam 10 tahun ke depan kemungkinan ada 2–3 kejadian serupa.',
          'Emas dan dolar naik justru saat rupiah dan saham tertekan — itulah fungsi penyeimbang (diversifikasi).',
          'Uang yang didiamkan di tabungan biasa (± 0–1%) kalah dari inflasi ± 3%: daya belinya turun ± 25% dalam 10 tahun.',
          'Kenaikan emas 4× dalam 10 tahun luar biasa; jangan dijadikan patokan 10 tahun ke depan.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'outlook-2036',
    title: 'Proyeksi 2027–2036: tiga skenario',
    summary: 'Apa kata IMF, Bank Dunia, BI, dan pemerintah — dan asumsi hasil per instrumen yang dipakai di My plan.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Perkiraan resmi',
        points: [
          'Pertumbuhan ekonomi: IMF ± 5,1% (2027) dan ± 5,2% jangka menengah; Bank Dunia 5,2%; OECD 5,0%. Target pemerintah (RPJMN) 8% di 2029 — selama 10 tahun terakhir realisasinya ± 5%.',
          'Inflasi: target BI 2,5% ± 1% (sampai 2027); IMF memperkirakan 2,8% di 2027.',
          'Suku bunga: BI Rate 6,25% (Des 2026), yield SBN 10 tahun ± 8% — tertinggi sejak pandemi. Asumsi APBN 2027: rupiah Rp17.500/USD.',
          'Target IHSG akhir 2027 dari analis: 5.500–7.000.',
        ],
      },
      {
        heading: 'Asumsi hasil per tahun di My plan (setelah pajak dan biaya umum)',
        table: {
          columns: ['Instrumen', 'Pesimis', 'Dasar', 'Optimis', 'Alasan'],
          rows: [
            ['Pasar uang / deposito', '2,5%', '3,75%', '4,75%', 'Mengikuti BI Rate; deposito bank besar kini 2,25–3%, pasar uang 2024–2025 ± 4–4,6%.'],
            ['SBN ritel / RD pendapatan tetap', '4,5%', '5,9%', '7%', 'Kupon terbaru 6,8–7% (bersih ± 6,2%); yield 10 th 8%.'],
            ['Emas (rupiah)', '1%', '6,5%', '11%', 'Model World Gold Council ± 5%/th dalam USD + rupiah melemah ± 3% − spread. Pesimis: emas jenuh setelah naik 4×.'],
            ['RD indeks saham', '2%', '9%', '14%', 'Dividen ± 2,5–3% + laba tumbuh mengikuti ekonomi nominal ± 8%. Optimis: valuasi pulih dari crash 2026. Pesimis: dekade hilang seperti 2016–2026.'],
            ['Saham pilihan sendiri', '0%', '8,5%', '15%', 'Mirip indeks tapi biaya transaksi lebih besar dan risiko salah pilih.'],
          ],
        },
      },
      {
        heading: 'Contoh: Rp50 juta ditaruh di satu instrumen selama 10 tahun',
        table: {
          columns: ['Instrumen', 'Pesimis', 'Dasar', 'Optimis'],
          rows: [
            ['Pasar uang / deposito', '± Rp64 juta', '± Rp72 juta', '± Rp80 juta'],
            ['SBN / pendapatan tetap', '± Rp78 juta', '± Rp89 juta', '± Rp98 juta'],
            ['Emas', '± Rp55 juta', '± Rp94 juta', '± Rp142 juta'],
            ['RD indeks saham', '± Rp61 juta', '± Rp118 juta', '± Rp185 juta'],
          ],
        },
      },
      {
        heading: 'Risiko yang perlu diwaspadai',
        points: [
          'Keuangan negara: defisit 2026 ± 2,85% PDB (batas UU 3%); Moody’s dan Fitch memberi outlook negatif; tiga menteri keuangan dalam ± 13 bulan.',
          'Pasar saham: keputusan MSCI soal status Indonesia paling lambat 30 Jun 2027 — bila diturunkan, dana asing bisa keluar lagi.',
          'Rupiah dan bunga global: The Fed kembali menaikkan bunga; rupiah di rekor terlemah.',
          'Harga minyak dan komoditas: Indonesia pengimpor minyak; IHSG banyak berisi saham tambang.',
        ],
      },
      {
        heading: 'Peluang',
        points: [
          'Titik awal murah: IHSG kembali ke level 2020; kupon SBN ± 7% tertinggi sejak 2018 — mengunci kupon tetap sekarang menarik bila inflasi ± 3%.',
          'Bonus demografi (usia produktif terbanyak ± 2030–2035) dan hilirisasi (nikel, baterai) bisa menopang pertumbuhan.',
          'BI Rate dekat puncak siklus: bila rupiah dan inflasi stabil, penurunan bunga menaikkan harga obligasi dan saham.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
];

export const APP_GUIDES: CareGuide[] = [
  {
    id: 'apps-overview',
    title: 'Aplikasi mana untuk apa, dan uangmu disimpan di mana',
    summary: 'Ringkasan: Bibit, Bareksa, Stockbit, Ajaib, IPOT, Tring!, Pluang. Detail tiap aplikasi di bawah.',
    symptoms: [],
    disclaimer: INVEST_DISCLAIMER,
    sections: [
      {
        heading: 'Analogi: aplikasi = toko, bukan brankas',
        points: [
          'Reksa dana: uang masuk ke rekening bank kustodian atas nama reksa dananya. Aplikasi (APERD) hanya kasir.',
          'Saham: uang di RDN (Rekening Dana Nasabah) atas namamu di bank (BCA, Permata, Jago, CIMB, dll.); saham dicatat KSEI. Sekuritas tidak boleh memakai uangmu.',
          'SBN: tercatat atas namamu di sistem Bank Indonesia/sub-registry; kupon masuk ke rekening bankmu.',
          'Emas digital: saldo gram dijamin emas fisik penyedia (Pegadaian, atau mitra lain). Di sinilah risiko platform paling terasa — pilih penyedia yang diawasi OJK dan bisa dicetak.',
        ],
      },
      {
        heading: 'Perbandingan cepat',
        table: {
          columns: ['Aplikasi', 'Reksa dana', 'SBN', 'Saham', 'Emas', 'Bank / tempat uang', 'Biaya saham (beli/jual)'],
          rows: [
            ['Bibit', 'Ya (robo)', 'Ya', 'Ya (Bibit Plus)', '—', 'Bank kustodian; bayar via Jago gratis', '± 0,15% / 0,25%'],
            ['Bareksa', 'Ya (200+)', 'Ya', 'Ya (Ciptadana)', 'Ya (3 mitra)', 'Kustodian; RDN BCA', 'cek di aplikasi'],
            ['Stockbit', 'Lewat Bibit', 'Lewat Bibit', 'Ya', '—', 'RDN BCA / Jago / Jago Syariah', '± 0,15% / 0,25%'],
            ['Ajaib', 'Ya', 'Obligasi', 'Ya + saham AS', '—', 'RDN Permata / CIMB Niaga', '0,1513% / 0,2513%'],
            ['IPOT / IPOT X', 'Ya', 'Ya', 'Ya + ETF', 'ETF emas', 'RDN BCA / Permata / Mandiri', '± 0,19% / 0,29%'],
            ['Tring! (Pegadaian)', '—', '—', '—', 'Ya, bisa dicetak', 'Saldo emas di Pegadaian (OJK)', '—'],
            ['Pluang', 'Ya', '—', 'Ya + saham AS', 'Ya', 'Emas di Pegadaian (klaim Pluang)', 'cek di aplikasi'],
          ],
        },
      },
      {
        heading: 'Saran kombinasi untuk Rp50 juta',
        points: [
          'Paling sederhana: Bibit (pasar uang, SBN, reksa dana indeks) + Tring! (emas). Dua aplikasi, semua kebutuhan tercakup.',
          'Suka membandingkan produk: Bareksa (reksa dana, SBN, emas dari mitra Pegadaian).',
          'Ingin belajar saham langsung: tambah Stockbit (komunitas, biaya rendah) atau Ajaib (paling simpel) untuk porsi kecil.',
          'Sudah nyaman di satu bank: aplikasi bank (deposito, SBN, reksa dana) atau sekuritas grup bank (MOST, BRIGHTS, BIONS).',
          'Hindari menyebar ke terlalu banyak aplikasi — sulit dipantau dan mudah lupa.',
        ],
      },
      {
        heading: 'Kenapa Bibit disebut lebih dulu, bukan Bareksa?',
        points: [
          'Kriteria: izin OJK → produk yang dibutuhkan → biaya → kemudahan → rekam jejak. Bibit dan Bareksa sama di tiga kriteria pertama: APERD berizin OJK, menjual reksa dana dan SBN, biaya beli/jual reksa dana umumnya 0%.',
          'Bibit unggul di kemudahan untuk yang belum pernah: robo-advisor, Nabung Rutin auto-debit, bayar gratis dari Bank Jago.',
          'Bareksa unggul di pilihan: 200+ reksa dana dan emas dari 3 mitra dalam satu aplikasi.',
          'Reksa dana yang sama memberi hasil yang sama di aplikasi mana pun. Jadi kalau sudah punya akun Bareksa, pakai saja — tidak ada alasan pindah.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
];
