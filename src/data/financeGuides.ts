import type { CareGuide } from './careGuides';
import { APP_GUIDES, HISTORY_GUIDES, INSTRUMENT_GUIDES, START_GUIDES } from './investGuides';

/*
 * Personal finance guides (Finance → Guide). Content in Indonesian (by request), same shape as the care guides.
 * General education, not investment advice or a product recommendation. Figures are rough ranges as of 2023–2025;
 * the guide tells the reader to check the latest numbers. Main sources:
 * - Bank Indonesia: inflation target 2,5% ± 1% (2024–2027), BI Rate, JISDOR exchange rate (bi.go.id).
 * - BPS: yearly CPI inflation (bps.go.id).
 * - LPS: deposit insurance up to Rp2 miliar per depositor per bank, "3T" conditions, guarantee rate (lps.go.id).
 * - PP 131/2000 (20% final tax on deposit / savings interest above Rp7,5 juta); PP 91/2021 (10% tax on bond coupons).
 * - Kemenkeu DJPPR: retail government bonds ORI, SR, SBR, ST, minimum Rp1 juta (kemenkeu.go.id/sbn).
 * - OJK: licensed institutions, mutual funds, bullion business (POJK 17/2024; "bank emas" launched Feb 2025 by
 *   Pegadaian and BSI), investor alerts and Satgas PASTI; contact 157 (ojk.go.id, sikapiuangmu.ojk.go.id).
 * - Pegadaian Tabungan Emas, Antam Logam Mulia: buy / buyback prices published daily (spread varies).
 * - Emergency fund months and the 50/30/20 split: common financial-planning rules of thumb (OJK Sikapi Uangmu).
 */

const FINANCE_DISCLAIMER =
  'Informasi edukasi umum, bukan saran investasi atau rekomendasi produk. Angka adalah perkiraan kasar; cek data dan suku bunga terbaru di situs BI, OJK, LPS, dan penyedia produk sebelum memutuskan.';

const SAVING_GUIDES: CareGuide[] = [
  {
    id: 'indonesia-outlook',
    title: 'Gambaran ekonomi Indonesia ke depan',
    summary: 'Inflasi, rupiah, dan harga emas: apa artinya untuk uang yang disimpan. Gambaran umum, bukan ramalan.',
    symptoms: [],
    disclaimer: FINANCE_DISCLAIMER,
    sections: [
      {
        heading: 'Kondisi beberapa tahun terakhir',
        table: {
          columns: ['Hal', 'Kondisi (2016 – Des 2026)', 'Artinya untuk kamu'],
          rows: [
            ['Inflasi', 'Rata-rata ± 2,9% per tahun (5,5% di 2022; ± 3% di 2026). Target BI 2,5% ± 1%.', 'Harga tetap naik tiap tahun. Uang yang didiamkan pelan-pelan kehilangan daya beli.'],
            ['Rupiah vs USD', 'Melemah dari Rp13.436 (akhir 2016) ke ± Rp18.400 (Des 2026, rekor terlemah) — ± 3% per tahun.', 'Barang impor, gadget, dan aset yang dihargai dalam dolar (termasuk emas) cenderung naik dalam rupiah.'],
            ['Harga emas', 'Emas Antam naik dari ± Rp588 ribu/gram (akhir 2016) ke Rp2,5 juta (akhir 2025); rekor ± Rp3,17 juta Jan 2026 lalu turun ke ± Rp2,5 juta (Des 2026).', 'Bagus sebagai pelindung nilai jangka panjang, tapi setelah naik tajam bisa turun atau datar cukup lama.'],
            ['Bunga simpanan', 'Tabungan biasa ± 0–1%; deposito bank besar ± 2,25–3%, bunga penjaminan LPS 4,25% (Des 2026); BI Rate naik ke 6,25%.', 'Tabungan biasa kalah dari inflasi. Untuk dana menganggur, cari tempat yang setidaknya menyamai inflasi.'],
          ],
        },
      },
      {
        heading: 'Yang masuk akal diasumsikan',
        points: [
          'Inflasi rata-rata ± 3% per tahun (dipakai sebagai default di Simulator). Harga barang ± 1,3x dalam 10 tahun.',
          'Rupiah tidak perlu ditebak naik-turunnya; yang penting jangan semua aset dalam bentuk uang tunai rupiah yang tidak berbunga.',
          'Tidak ada yang bisa memastikan harga emas, kurs, atau suku bunga tahun depan. Siapkan diri untuk berbagai kemungkinan, bukan satu tebakan.',
        ],
      },
      {
        heading: 'Prinsip yang tetap berlaku',
        points: [
          'Urutan: dana darurat → lunasi utang berbunga tinggi (kartu kredit, paylater, pinjol) → tujuan jangka menengah → investasi jangka panjang.',
          'Sebar di beberapa tempat (tabungan, reksa dana pasar uang / deposito, SBN, emas) supaya tidak bergantung pada satu aset.',
          'Rutin lebih penting daripada waktu yang "tepat": menabung tiap bulan dengan nominal tetap meratakan harga beli.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'cash-at-home',
    title: 'Perlu simpan uang tunai di rumah?',
    summary: 'Secukupnya saja: 1–2 minggu kebutuhan. Lebih dari itu tergerus inflasi dan berisiko hilang.',
    symptoms: [],
    disclaimer: FINANCE_DISCLAIMER,
    sections: [
      {
        heading: 'Jawaban singkat',
        points: [
          'Simpan uang tunai fisik secukupnya, ± 1–2 minggu kebutuhan rumah tangga (dihitung otomatis di halaman Emergency Fund).',
          'Gunanya untuk kondisi darurat: listrik padam, ATM / QRIS / m-banking gangguan, bencana, atau warung yang hanya terima tunai.',
          'Sisanya taruh di bank atau instrumen yang aman dan mudah dicairkan, bukan di bawah kasur.',
        ],
      },
      {
        heading: 'Kenapa jangan banyak-banyak',
        table: {
          columns: ['Risiko', 'Penjelasan'],
          rows: [
            ['Inflasi', 'Rp10 juta tunai hari ini dengan inflasi 3% hanya bernilai ± Rp7,4 juta dalam 10 tahun.'],
            ['Hilang / rusak', 'Pencurian, kebakaran, banjir, rayap. Tidak ada asuransi atau penjaminan LPS untuk uang di rumah.'],
            ['Godaan belanja', 'Uang yang terlihat dan mudah diambil lebih cepat habis.'],
            ['Tidak berkembang', 'Di deposito atau reksa dana pasar uang uangnya tetap bisa dicairkan cepat dan dapat imbal hasil.'],
          ],
        },
      },
      {
        heading: 'Tips',
        points: [
          'Simpan pecahan kecil (Rp10.000–Rp50.000) supaya mudah dipakai saat darurat.',
          'Taruh di tempat aman yang diketahui pasangan / anggota keluarga dewasa.',
          'Isi ulang setelah dipakai, dan cek setahun sekali (uang lusuh / rusak bisa ditukar di bank).',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'emergency-fund',
    title: 'Dana darurat: berapa dan disimpan di mana',
    summary: '3–12 bulan pengeluaran, tergantung kestabilan penghasilan. Ini fondasi sebelum investasi apa pun.',
    symptoms: [],
    disclaimer: FINANCE_DISCLAIMER,
    sections: [
      {
        heading: 'Berapa besar',
        table: {
          columns: ['Kondisi', 'Target'],
          rows: [
            ['Dua penghasilan tetap, belum ada tanggungan', '3 bulan pengeluaran'],
            ['Satu penghasilan, atau ada tanggungan (anak, orang tua)', '6 bulan pengeluaran'],
            ['Penghasilan tidak tetap (freelance, usaha, komisi)', '9–12 bulan pengeluaran'],
          ],
        },
        points: ['Yang dihitung pengeluaran bulanan, bukan gaji. Kalau pengeluaran Rp6 juta, target 6 bulan = Rp36 juta.'],
      },
      {
        heading: 'Disimpan di mana',
        table: {
          columns: ['Bagian', 'Tempat', 'Alasan'],
          rows: [
            ['± 2 minggu', 'Uang tunai di rumah', 'Darurat saat sistem pembayaran gangguan.'],
            ['± 1 bulan', 'Tabungan bank (terpisah dari rekening gaji)', 'Bisa dipakai saat itu juga; dijamin LPS.'],
            ['Sisanya', 'Reksa dana pasar uang atau deposito', 'Cair ± 1–2 hari kerja (deposito: pilih tenor pendek / ARO), imbal hasil lebih tinggi.'],
          ],
        },
        points: [
          'Bukan di saham, kripto, atau emas: harganya bisa sedang turun tepat saat uangnya dibutuhkan.',
          'Pisahkan rekeningnya supaya tidak terpakai untuk belanja sehari-hari.',
        ],
      },
      {
        heading: 'Cara mengumpulkan',
        points: [
          'Sisihkan di awal bulan (auto-debit setelah gajian), bukan dari sisa belanja.',
          'Bonus, THR, dan uang kaget: sebagian langsung masuk dana darurat sampai target tercapai.',
          'Kalau terpakai, isi ulang dulu sebelum lanjut investasi lain.',
          'Naikkan target saat pengeluaran naik (menikah, punya anak, pindah rumah).',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'savings-rate',
    title: 'Berapa persen dari gaji yang ditabung?',
    summary: 'Patokan 50/30/20, minimal 10–20% untuk tabungan dan investasi. Hitung skenariomu di Simulator.',
    symptoms: [],
    disclaimer: FINANCE_DISCLAIMER,
    sections: [
      {
        heading: 'Patokan 50/30/20',
        table: {
          columns: ['Porsi', 'Untuk', 'Contoh gaji Rp10 juta'],
          rows: [
            ['50%', 'Kebutuhan: makan, sewa / cicilan rumah, listrik, transport, sekolah, asuransi', 'Rp5.000.000'],
            ['30%', 'Keinginan: makan di luar, hiburan, liburan, hobi', 'Rp3.000.000'],
            ['20%', 'Tabungan, dana darurat, investasi, pelunasan utang', 'Rp2.000.000'],
          ],
        },
        points: ['Ini patokan, bukan aturan. Kalau biaya hidup tinggi, mulai dari 10% dan naikkan pelan-pelan.'],
      },
      {
        heading: 'Kenapa persentase lebih penting dari nominal',
        points: [
          'Menabung 20% dengan imbal hasil 4,5% selama 10 tahun menghasilkan ± 2x lipat hasil menabung 10% — selisihnya bertambah besar seiring waktu.',
          'Setiap naik gaji, naikkan juga persentase tabungan (misal setengah dari kenaikan gaji langsung ditabung) supaya gaya hidup tidak ikut naik semua.',
          'Mulai lebih awal lebih berpengaruh daripada mencari imbal hasil tinggi.',
        ],
      },
      {
        heading: 'Hal yang sering terlupa',
        points: [
          'Utang berbunga tinggi (kartu kredit ± 1,75%/bulan, paylater, pinjol) lebih mahal daripada hasil investasi mana pun — lunasi dulu.',
          'Asuransi kesehatan (BPJS Kesehatan) termasuk kebutuhan, bukan pilihan.',
          'Tujuan jangka panjang (pendidikan anak, pensiun) perlu dihitung terpisah dengan inflasi.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'where-to-save',
    title: 'Tempat menyimpan uang: tabungan, deposito, reksa dana pasar uang, SBN',
    summary: 'Perbandingan imbal hasil, pajak, risiko, dan kecepatan cair. Angka perkiraan, cek yang terbaru.',
    symptoms: [],
    disclaimer: FINANCE_DISCLAIMER,
    sections: [
      {
        heading: 'Perbandingan',
        table: {
          columns: ['Tempat', 'Imbal hasil / tahun (perkiraan)', 'Pajak', 'Penjaminan / risiko', 'Cair'],
          rows: [
            ['Uang tunai', '0%', '—', 'Tidak dijamin; risiko hilang', 'Langsung'],
            ['Tabungan bank', '± 0–1%, bisa minus setelah biaya admin', '20% final atas bunga (saldo > Rp7,5 juta)', 'Dijamin LPS s.d. Rp2 miliar per bank', 'Langsung'],
            ['Deposito', '± 3–4,5% sebelum pajak', '20% final atas bunga', 'Dijamin LPS bila bunga ≤ tingkat penjaminan LPS', 'Saat jatuh tempo (cair awal kena penalti)'],
            ['Reksa dana pasar uang', '± 4–5% bersih', 'Bukan objek pajak bagi investor', 'Tidak dijamin LPS; risiko rendah, nilai bisa sedikit naik-turun', '± 1–2 hari kerja'],
            ['SBN ritel (ORI, SR, SBR, ST)', 'Kupon ± 5,5–6,5%', '10% final atas kupon', 'Dijamin negara (UU SUN / SBSN)', 'ORI/SR bisa dijual di pasar sekunder; SBR/ST punya early redemption terbatas'],
            ['Emas', 'Tidak ada bunga; untung dari kenaikan harga', 'Lihat aturan & struk terbaru', 'Harga bisa turun; selisih jual-beli ± 3–10%', 'Digital cepat; fisik perlu dijual ke butik / toko'],
          ],
        },
      },
      {
        heading: 'Syarat penjaminan LPS (3T)',
        points: [
          'Tercatat dalam pembukuan bank.',
          'Tingkat bunga tidak melebihi tingkat bunga penjaminan LPS (bunga "spesial" di atas itu tidak dijamin).',
          'Tidak melakukan tindakan yang merugikan bank (misal kredit macet).',
          'Batas Rp2 miliar per nasabah per bank. Di atas itu, sebar ke beberapa bank.',
        ],
      },
      {
        heading: 'Cara memilih',
        points: [
          'Untuk dibutuhkan < 1 tahun / dana darurat: tabungan + reksa dana pasar uang / deposito.',
          'Untuk 1–3 tahun: deposito, SBN ritel tenor pendek, reksa dana pendapatan tetap.',
          'Untuk > 5 tahun: SBN, emas sebagian, dan (bila paham risikonya) reksa dana saham / saham.',
          'Beli SBN ritel lewat mitra distribusi resmi (bank, sekuritas, aplikasi) saat masa penawaran; minimal Rp1 juta.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'gold-should-i',
    title: 'Perlu simpan uang dalam bentuk emas?',
    summary: 'Boleh, sebagai pelindung nilai jangka panjang (5–15% aset), setelah dana darurat aman. Bukan untuk untung cepat.',
    symptoms: [],
    disclaimer: FINANCE_DISCLAIMER,
    sections: [
      {
        heading: 'Kelebihan dan kekurangan',
        table: {
          columns: ['Kelebihan', 'Kekurangan'],
          rows: [
            ['Cenderung naik saat rupiah melemah atau ekonomi tidak pasti', 'Tidak menghasilkan bunga / dividen'],
            ['Mudah dibeli mulai dari nominal kecil (emas digital)', 'Selisih harga beli dan jual kembali ± 3–10%: dijual cepat biasanya rugi'],
            ['Diakui di mana-mana dan mudah dijual', 'Harga bisa turun atau datar bertahun-tahun, apalagi setelah naik tajam'],
            ['Tidak bergantung pada satu bank atau perusahaan (emas fisik)', 'Emas fisik perlu tempat simpan yang aman'],
          ],
        },
      },
      {
        heading: 'Cara yang masuk akal',
        points: [
          'Dana darurat dulu. Emas bukan dana darurat karena harganya bisa sedang turun saat uangnya dibutuhkan.',
          'Porsi umum 5–15% dari total tabungan & investasi.',
          'Simpan minimal 3–5 tahun supaya kenaikan harga menutupi selisih jual-beli.',
          'Beli rutin dengan nominal tetap tiap bulan (misal Rp200 ribu), jangan sekaligus di harga puncak.',
          'Bandingkan harga beli dan harga buyback di hari yang sama; selisihnya adalah "biaya" kamu.',
          'Perhiasan bukan investasi yang efisien: ada ongkos pembuatan dan potongan saat dijual.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'gold-digital-vs-physical',
    title: 'Emas online (digital) atau emas fisik?',
    summary: 'Pola umum: cicil di emas digital resmi, cetak jadi fisik saat sudah ± 5–10 gram.',
    symptoms: [],
    disclaimer: FINANCE_DISCLAIMER,
    sections: [
      {
        heading: 'Perbandingan',
        table: {
          columns: ['', 'Emas digital / online', 'Emas fisik (batangan)'],
          rows: [
            ['Contoh', 'Pegadaian Tabungan Emas, bank emas (BSI, Pegadaian), aplikasi berizin', 'Antam Logam Mulia, UBS, Galeri24 (Pegadaian)'],
            ['Mulai dari', 'Nominal kecil (puluhan ribu rupiah)', 'Mulai 0,5–1 gram'],
            ['Selisih jual-beli', 'Umumnya lebih kecil', 'Lebih besar, terutama ukuran kecil'],
            ['Penyimpanan', 'Disimpan penyedia; tidak perlu tempat', 'Sendiri: brankas, safe deposit box; risiko hilang'],
            ['Risiko utama', 'Bergantung pada penyedia: pilih yang diawasi OJK', 'Kehilangan, pemalsuan, sertifikat rusak'],
            ['Menjual', 'Cepat lewat aplikasi', 'Ke butik / Pegadaian / toko emas; bawa sertifikat & nota'],
          ],
        },
      },
      {
        heading: 'Rekomendasi umum',
        points: [
          'Cicil di emas digital resmi tiap bulan, lalu cetak jadi batangan fisik saat terkumpul ± 5–10 gram (biaya cetak per keping lebih ringan di ukuran besar).',
          'Simpan sertifikat, kemasan asli, dan nota pembelian — harga jual kembali bisa lebih rendah tanpa itu.',
          'Hindari aplikasi yang tidak jelas izinnya, menjanjikan imbal hasil tetap dari emas, atau tidak bisa dicetak / ditarik fisik.',
          'Cek izin penyedia di ojk.go.id. Simpan bukti setiap transaksi.',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
  {
    id: 'investment-scams',
    title: 'Mengenali investasi bodong',
    summary: 'Untung besar tetap, tanpa risiko, ajak teman = tanda bahaya. Cek legal dan logis sebelum menaruh uang.',
    symptoms: [],
    alert: 'Imbal hasil tinggi yang "pasti" dan "tanpa risiko" hampir selalu penipuan.',
    disclaimer: FINANCE_DISCLAIMER,
    sections: [
      {
        heading: 'Ciri-ciri',
        points: [
          'Menjanjikan untung tetap tinggi (misal 5–10% per bulan) atau "pasti balik modal".',
          'Bonus dari merekrut anggota baru (member get member, skema piramida / Ponzi).',
          'Memakai nama tokoh, influencer, atau tempat ibadah untuk meyakinkan.',
          'Mendesak: "slot terbatas", "promo hari ini saja".',
          'Izin tidak jelas, atau hanya punya izin usaha (NIB/SIUP) tapi bukan izin dari OJK untuk mengelola dana.',
          'Tidak bisa menjelaskan dari mana keuntungannya.',
        ],
      },
      {
        heading: 'Cek 2L: legal dan logis',
        points: [
          'Legal: cek nama perusahaan & produk di ojk.go.id atau hubungi kontak OJK 157 (WA 081-157-157-157).',
          'Logis: bandingkan dengan bunga deposito dan kupon SBN. Jauh lebih tinggi tanpa risiko jelas = tidak masuk akal.',
          'Laporkan entitas ilegal ke Satgas PASTI (Satuan Tugas Pemberantasan Aktivitas Keuangan Ilegal).',
        ],
      },
    ],
    relatedMedicineIds: [],
  },
];

/** Investing guides from Finance → Invest, so the guide search finds them too. */
export const FINANCE_GUIDES: CareGuide[] = [...SAVING_GUIDES, ...INSTRUMENT_GUIDES, ...START_GUIDES, ...APP_GUIDES, ...HISTORY_GUIDES];

export const FINANCE_TOPICS: { id: string; label: string; guideIds: string[] }[] = [
  { id: 'outlook', label: 'Indonesia outlook', guideIds: ['indonesia-outlook', ...HISTORY_GUIDES.map((g) => g.id)] },
  { id: 'investing', label: 'Investing', guideIds: [...INSTRUMENT_GUIDES, ...START_GUIDES, ...APP_GUIDES].map((g) => g.id) },
  { id: 'cash', label: 'Cash & emergency fund', guideIds: ['cash-at-home', 'emergency-fund'] },
  { id: 'saving', label: 'Saving & where to keep it', guideIds: ['savings-rate', 'where-to-save'] },
  { id: 'gold', label: 'Gold', guideIds: ['gold-should-i', 'gold-digital-vs-physical'] },
  { id: 'safety', label: 'Scams', guideIds: ['investment-scams'] },
];
